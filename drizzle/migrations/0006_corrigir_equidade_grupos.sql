create or replace function public.painel_equidade() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare res jsonb := '{}'; dim text; tmp jsonb;
begin
  if not public.has_role(auth.uid(),'equipe') then raise exception 'acesso negado'; end if;
  foreach dim in array array['curso','turno','modalidade'] loop
    execute format($q$
      with g as (
        select coalesce(p.%1$I,'Não informado') as g, p.id as user_id
        from public.perfis p join public.user_roles ur on ur.user_id=p.id and ur.role='estudante'
      ), s as (
        select g.g, count(distinct g.user_id)::int n,
          (select count(*) from public.feedbacks f join g on g.user_id=f.user_id) fb,
          (select count(*) from public.feedbacks f join g on g.user_id=f.user_id and f.nota=0) nu,
          (select count(*) from public.conversas c join g on g.user_id=c.user_id) cv,
          (select count(*) from public.protocolos o join g on g.user_id=o.user_id and o.tipo='contestacao') ct
        from g group by g.g
      )
      select coalesce(jsonb_agg(jsonb_build_object('grupo',s.g,'estudantes',s.n,'ocultado',s.n<3,
        'taxa_nao_util', case when s.n<3 or s.fb=0 then null else round(100.0*s.nu/s.fb,1) end,
        'taxa_contestacao', case when s.n<3 or s.cv=0 then null else round(100.0*s.ct/s.cv,1) end) order by s.g),'[]')
      from s$q$, dim)
    into tmp;
    res := res || jsonb_build_object(dim, tmp);
  end loop;
  return res;
end; $$;