create or replace function public.painel_equidade() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare res jsonb := '{}'; dim text; tmp jsonb;
begin
  if not public.has_role(auth.uid(),'equipe') then raise exception 'acesso negado'; end if;
  foreach dim in array array['curso','turno','modalidade'] loop
    with g as (
      select coalesce(case dim when 'curso' then p.curso when 'turno' then p.turno else p.modalidade end,'Não informado') as g, p.id as user_id
      from public.perfis p join public.user_roles ur on ur.user_id=p.id and ur.role='estudante'
    ), base as (select g, count(*)::int n from g group by g),
    fb as (select g.g, count(*)::int total, count(*) filter (where f.nota=0)::int nu from g join public.feedbacks f on f.user_id=g.user_id group by g.g),
    cv as (select g.g, count(*)::int total from g join public.conversas c on c.user_id=g.user_id group by g.g),
    ct as (select g.g, count(*)::int total from g join public.protocolos o on o.user_id=g.user_id and o.tipo='contestacao' group by g.g)
    select coalesce(jsonb_agg(jsonb_build_object('grupo',b.g,'estudantes',b.n,'ocultado',b.n<3,
      'taxa_nao_util', case when b.n<3 or coalesce(fb.total,0)=0 then null else round(100.0*fb.nu/fb.total,1) end,
      'taxa_contestacao', case when b.n<3 or coalesce(cv.total,0)=0 then null else round(100.0*coalesce(ct.total,0)/cv.total,1) end) order by b.g),'[]')
    into tmp
    from base b left join fb on fb.g=b.g left join cv on cv.g=b.g left join ct on ct.g=b.g;
    res := res || jsonb_build_object(dim, tmp);
  end loop;
  return res;
end; $$;