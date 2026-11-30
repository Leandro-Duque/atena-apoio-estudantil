create or replace function public.painel_equidade() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare res jsonb := '{}'; dim text; tmp jsonb;
begin
  if not public.has_role(auth.uid(),'equipe') then raise exception 'acesso negado'; end if;
  foreach dim in array array['curso','turno','modalidade'] loop
    execute format($q$
      select coalesce(jsonb_agg(jsonb_build_object('grupo',s.g,'estudantes',s.n,'ocultado',s.n<3,
        'taxa_nao_util', case when s.n<3 or s.fb=0 then null else round(100.0*s.nu/s.fb,1) end,
        'taxa_contestacao', case when s.n<3 or s.cv=0 then null else round(100.0*s.ct/s.cv,1) end) order by s.g),'[]')
      from (
        select g.g, count(distinct g.user_id)::int n,
          (select count(*) from public.feedbacks f where f.user_id in (select g2.user_id from g g2 where g2.g=g.g)) fb,
          (select count(*) from public.feedbacks f where f.nota=0 and f.user_id in (select g2.user_id from g g2 where g2.g=g.g)) nu,
          (select count(*) from public.conversas c where c.user_id in (select g2.user_id from g g2 where g2.g=g.g)) cv,
          (select count(*) from public.protocolos o where o.tipo='contestacao' and o.user_id in (select g2.user_id from g g2 where g2.g=g.g)) ct
        from g group by g.g
      ) s$q$, dim)
    into tmp;
    res := res || jsonb_build_object(dim, tmp);
  end loop;
  return res;
end; $$;