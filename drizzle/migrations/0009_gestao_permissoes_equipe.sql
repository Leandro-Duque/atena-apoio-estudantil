CREATE OR REPLACE FUNCTION public.listar_permissoes()
RETURNS TABLE(user_id uuid, nome text, email text, matricula text, curso text, papel text, setores text[])
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'equipe') THEN RAISE EXCEPTION 'Acesso restrito à equipe' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT p.id,p.nome,p.email,p.matricula,p.curso,
 CASE WHEN public.has_role(p.id,'equipe') THEN 'equipe' ELSE 'estudante' END,
 ARRAY(SELECT s.setor FROM public.equipe_setores s WHERE s.user_id=p.id ORDER BY s.setor)
 FROM public.perfis p ORDER BY p.nome,p.id;
END; $$;
REVOKE ALL ON FUNCTION public.listar_permissoes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.listar_permissoes() TO authenticated;
CREATE OR REPLACE FUNCTION public.atualizar_permissoes(_user_id uuid, _papel text, _setores text[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(730126);
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'equipe') THEN RAISE EXCEPTION 'Acesso restrito à equipe' USING ERRCODE='42501'; END IF;
 IF _papel IS NULL OR _papel NOT IN ('estudante','equipe') THEN RAISE EXCEPTION 'Papel inválido'; END IF;
 IF _setores IS NULL OR cardinality(_setores)>3 OR EXISTS(SELECT 1 FROM unnest(_setores) s WHERE s IS NULL OR s NOT IN ('Assistência Estudantil','Acessibilidade','Acolhimento Psicológico')) THEN RAISE EXCEPTION 'Setor inválido'; END IF;
 IF _papel='estudante' AND cardinality(_setores)>0 THEN RAISE EXCEPTION 'Estudantes não podem ter setores de equipe'; END IF;
 IF _user_id=auth.uid() AND _papel<>'equipe' THEN RAISE EXCEPTION 'Você não pode retirar seu próprio acesso de equipe'; END IF;
 PERFORM 1 FROM public.perfis WHERE id=_user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Conta não encontrada'; END IF;
 IF _papel='equipe' THEN
  INSERT INTO public.user_roles(user_id,role) VALUES(_user_id,'equipe') ON CONFLICT(user_id,role) DO NOTHING;
 ELSE
  DELETE FROM public.user_roles WHERE user_id=_user_id AND role='equipe';
  INSERT INTO public.user_roles(user_id,role) VALUES(_user_id,'estudante') ON CONFLICT(user_id,role) DO NOTHING;
 END IF;
 DELETE FROM public.equipe_setores WHERE user_id=_user_id;
 IF _papel='equipe' THEN INSERT INTO public.equipe_setores(user_id,setor) SELECT _user_id,s FROM (SELECT DISTINCT unnest(_setores) s) x; END IF;
 INSERT INTO public.logs_acoes(user_id,acao,detalhes) VALUES(auth.uid(),'permissoes_atualizadas',NULL);
END; $$;
REVOKE ALL ON FUNCTION public.atualizar_permissoes(uuid,text,text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.atualizar_permissoes(uuid,text,text[]) TO authenticated;
CREATE OR REPLACE FUNCTION public.mascarar_log()
RETURNS trigger LANGUAGE plpgsql SET search_path TO public
AS $$
begin
 new.acao := case when new.acao in ('aceite_privacidade','download_dados','pedido_exclusao','pedido_exclusao_conta','memoria_longa_ligada','memoria_longa_desligada','resumo_apagado','todos_resumos_apagados','preferencias_atualizadas','sessao_encerrada','consulta_documento','protocolo_aberto','contestacao_aberta','encaminhamento','urgencia_detectada','feedback_registrado','conversa_encerrada','permissoes_atualizadas') then public.mascarar_texto(new.acao) else 'acao_registrada' end;
 new.detalhes := null;
 return new;
end $$;