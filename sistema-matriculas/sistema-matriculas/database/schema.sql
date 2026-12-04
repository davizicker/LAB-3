-- =====================================================================
--  Sistema de Matrículas — Esquema do banco (Supabase / PostgreSQL)
--  Execute este arquivo inteiro no SQL Editor do Supabase.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABELAS
-- ---------------------------------------------------------------------

create table if not exists public.cursos (
  id          bigint generated always as identity primary key,
  nome        text not null unique,
  creditos    int  not null check (creditos > 0),
  created_at  timestamptz not null default now()
);

-- Perfil de todos os usuários (Aluno, Professor, Secretaria).
-- A senha fica no Supabase Auth (auth.users).
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nome        text not null,
  email       text not null,
  tipo        text not null default 'ALUNO'
              check (tipo in ('ALUNO', 'PROFESSOR', 'SECRETARIA')),
  matricula   text unique,
  curso_id    bigint references public.cursos (id) on delete set null,
  created_at  timestamptz not null default now()
);

-- Período em que os alunos podem se matricular / cancelar (1 por semestre).
create table if not exists public.periodos_matricula (
  id           bigint generated always as identity primary key,
  semestre     text not null unique check (semestre ~ '^[0-9]{4}/[12]$'),
  data_inicio  timestamptz not null,
  data_fim     timestamptz not null,
  encerrado    boolean not null default false,
  check (data_fim > data_inicio)
);

-- Currículo de um curso para um semestre (gerado pela secretaria).
create table if not exists public.curriculos (
  id          bigint generated always as identity primary key,
  curso_id    bigint not null references public.cursos (id) on delete cascade,
  periodo_id  bigint not null references public.periodos_matricula (id) on delete cascade,
  unique (curso_id, periodo_id)
);

create table if not exists public.disciplinas (
  id            bigint generated always as identity primary key,
  curriculo_id  bigint not null references public.curriculos (id) on delete cascade,
  professor_id  uuid references public.profiles (id) on delete set null,
  codigo        text not null,
  nome          text not null,
  creditos      int  not null check (creditos > 0),
  valor         numeric(10, 2) not null default 0 check (valor >= 0),
  -- ABERTA: inscrições abertas | ATIVA: vai ocorrer | CANCELADA: < 3 alunos
  status        text not null default 'ABERTA'
                check (status in ('ABERTA', 'ATIVA', 'CANCELADA')),
  unique (curriculo_id, codigo)
);

create table if not exists public.matriculas (
  id             bigint generated always as identity primary key,
  aluno_id       uuid   not null references public.profiles (id) on delete cascade,
  disciplina_id  bigint not null references public.disciplinas (id) on delete cascade,
  tipo           text   not null check (tipo in ('OBRIGATORIA', 'OPTATIVA')),
  status         text   not null default 'ATIVA' check (status in ('ATIVA', 'CANCELADA')),
  created_at     timestamptz not null default now(),
  cancelada_em   timestamptz
);

-- Um aluno não pode ter duas matrículas ativas na mesma disciplina.
create unique index if not exists matriculas_ativa_unica
  on public.matriculas (aluno_id, disciplina_id) where status = 'ATIVA';

-- Notificações enviadas ao Sistema de Cobranças (1 por aluno/semestre).
create table if not exists public.cobrancas (
  id               bigint generated always as identity primary key,
  aluno_id         uuid   not null references public.profiles (id) on delete cascade,
  periodo_id       bigint not null references public.periodos_matricula (id) on delete cascade,
  qtd_disciplinas  int    not null default 0,
  valor_total      numeric(10, 2) not null default 0,
  notificado_em    timestamptz not null default now(),
  unique (aluno_id, periodo_id)
);

-- ---------------------------------------------------------------------
-- 2. FUNÇÕES AUXILIARES
-- ---------------------------------------------------------------------

-- Tipo do usuário logado (security definer evita recursão nas policies).
create or replace function public.tipo_usuario()
returns text language sql stable security definer set search_path = public as $$
  select tipo from public.profiles where id = auth.uid();
$$;

-- Cria o perfil automaticamente quando um usuário é criado no Auth.
-- Todo usuário nasce como ALUNO; só a secretaria pode alterar o tipo.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nome, email)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nome', ''), split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 3. VIEW de disciplinas com nº de matriculados (usada por todos os perfis)
-- ---------------------------------------------------------------------

create or replace view public.vw_disciplinas as
select
  d.id, d.curriculo_id, d.professor_id, d.codigo, d.nome, d.creditos, d.valor, d.status,
  c.curso_id,
  cu.nome              as curso_nome,
  c.periodo_id,
  p.semestre,
  p.data_inicio,
  p.data_fim,
  p.encerrado          as periodo_encerrado,
  pr.nome              as professor_nome,
  (select count(*) from public.matriculas m
    where m.disciplina_id = d.id and m.status = 'ATIVA')::int as qtd_matriculados
from public.disciplinas d
join public.curriculos c          on c.id  = d.curriculo_id
join public.cursos cu             on cu.id = c.curso_id
join public.periodos_matricula p  on p.id  = c.periodo_id
left join public.profiles pr      on pr.id = d.professor_id;

revoke all on public.vw_disciplinas from anon;
grant select on public.vw_disciplinas to authenticated;

-- ---------------------------------------------------------------------
-- 4. REGRAS DE NEGÓCIO (RPC)
-- ---------------------------------------------------------------------

-- Recalcula a cobrança de um aluno no semestre (uso interno).
create or replace function public._recalcular_cobranca(p_aluno uuid, p_periodo bigint)
returns public.cobrancas language plpgsql security definer set search_path = public as $$
declare
  v_qtd   int;
  v_valor numeric(10, 2);
  v_cob   public.cobrancas;
begin
  select count(*), coalesce(sum(d.valor), 0)
    into v_qtd, v_valor
    from public.matriculas m
    join public.disciplinas d on d.id = m.disciplina_id
    join public.curriculos  c on c.id = d.curriculo_id
   where m.aluno_id = p_aluno and m.status = 'ATIVA' and c.periodo_id = p_periodo;

  insert into public.cobrancas (aluno_id, periodo_id, qtd_disciplinas, valor_total, notificado_em)
  values (p_aluno, p_periodo, v_qtd, v_valor, now())
  on conflict (aluno_id, periodo_id) do update
     set qtd_disciplinas = excluded.qtd_disciplinas,
         valor_total     = excluded.valor_total,
         notificado_em   = excluded.notificado_em
  returning * into v_cob;

  return v_cob;
end;
$$;

-- Matricula o aluno logado em uma disciplina.
create or replace function public.matricular(p_disciplina_id bigint, p_tipo text)
returns public.matriculas language plpgsql security definer set search_path = public as $$
declare
  v_aluno    uuid := auth.uid();
  v_disc     public.disciplinas;
  v_periodo  public.periodos_matricula;
  v_qtd      int;
  v_limite   int;
  v_mat      public.matriculas;
begin
  if v_aluno is null or public.tipo_usuario() is distinct from 'ALUNO' then
    raise exception 'Apenas alunos podem se matricular em disciplinas.';
  end if;

  if p_tipo not in ('OBRIGATORIA', 'OPTATIVA') then
    raise exception 'Tipo de matrícula inválido.';
  end if;

  -- trava a disciplina e o aluno para evitar corrida (vagas e limites)
  select * into v_disc from public.disciplinas where id = p_disciplina_id for update;
  if not found then
    raise exception 'Disciplina não encontrada.';
  end if;
  perform 1 from public.profiles where id = v_aluno for update;

  select p.* into v_periodo
    from public.periodos_matricula p
    join public.curriculos c on c.periodo_id = p.id
   where c.id = v_disc.curriculo_id;

  if v_periodo.encerrado or now() not between v_periodo.data_inicio and v_periodo.data_fim then
    raise exception 'O período de matrículas do semestre % não está aberto.', v_periodo.semestre;
  end if;

  if v_disc.status <> 'ABERTA' then
    raise exception 'A disciplina % não está aberta para matrículas.', v_disc.nome;
  end if;

  if exists (select 1 from public.matriculas
              where aluno_id = v_aluno and disciplina_id = v_disc.id and status = 'ATIVA') then
    raise exception 'Você já está matriculado em %.', v_disc.nome;
  end if;

  select count(*) into v_qtd from public.matriculas
   where disciplina_id = v_disc.id and status = 'ATIVA';
  if v_qtd >= 60 then
    raise exception 'Inscrições encerradas: % atingiu o limite de 60 alunos.', v_disc.nome;
  end if;

  v_limite := case p_tipo when 'OBRIGATORIA' then 4 else 2 end;
  select count(*) into v_qtd
    from public.matriculas m
    join public.disciplinas d on d.id = m.disciplina_id
    join public.curriculos  c on c.id = d.curriculo_id
   where m.aluno_id = v_aluno and m.status = 'ATIVA' and m.tipo = p_tipo
     and c.periodo_id = v_periodo.id;
  if v_qtd >= v_limite then
    raise exception 'Limite atingido: no máximo % disciplinas % por semestre.',
      v_limite, case p_tipo when 'OBRIGATORIA' then 'obrigatórias (1ª opção)' else 'optativas' end;
  end if;

  insert into public.matriculas (aluno_id, disciplina_id, tipo)
  values (v_aluno, v_disc.id, p_tipo)
  returning * into v_mat;

  return v_mat;
end;
$$;

-- Cancela uma matrícula do aluno logado (apenas durante o período).
create or replace function public.cancelar_matricula(p_matricula_id bigint)
returns public.matriculas language plpgsql security definer set search_path = public as $$
declare
  v_mat      public.matriculas;
  v_periodo  public.periodos_matricula;
begin
  select * into v_mat from public.matriculas
   where id = p_matricula_id and aluno_id = auth.uid() for update;
  if not found then
    raise exception 'Matrícula não encontrada.';
  end if;
  if v_mat.status <> 'ATIVA' then
    raise exception 'Esta matrícula já está cancelada.';
  end if;

  select p.* into v_periodo
    from public.periodos_matricula p
    join public.curriculos  c on c.periodo_id = p.id
    join public.disciplinas d on d.curriculo_id = c.id
   where d.id = v_mat.disciplina_id;

  if v_periodo.encerrado or now() not between v_periodo.data_inicio and v_periodo.data_fim then
    raise exception 'Cancelamentos só são permitidos durante o período de matrículas.';
  end if;

  update public.matriculas
     set status = 'CANCELADA', cancelada_em = now()
   where id = v_mat.id
  returning * into v_mat;

  return v_mat;
end;
$$;

-- Notifica o Sistema de Cobranças sobre a inscrição do aluno logado no semestre.
create or replace function public.notificar_cobranca(p_periodo_id bigint)
returns public.cobrancas language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.tipo_usuario() is distinct from 'ALUNO' then
    raise exception 'Apenas alunos geram cobranças.';
  end if;
  return public._recalcular_cobranca(auth.uid(), p_periodo_id);
end;
$$;

-- Encerra o período: disciplinas com >= 3 alunos ficam ATIVAS, as demais CANCELADAS.
create or replace function public.encerrar_periodo(p_periodo_id bigint)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_ativas     int;
  v_canceladas int;
  v_aluno      uuid;
begin
  if public.tipo_usuario() is distinct from 'SECRETARIA' then
    raise exception 'Apenas a secretaria pode encerrar o período de matrículas.';
  end if;
  if not exists (select 1 from public.periodos_matricula where id = p_periodo_id) then
    raise exception 'Período não encontrado.';
  end if;

  update public.disciplinas d
     set status = case
       when (select count(*) from public.matriculas m
              where m.disciplina_id = d.id and m.status = 'ATIVA') >= 3
       then 'ATIVA' else 'CANCELADA' end
   where d.status = 'ABERTA'
     and d.curriculo_id in (select id from public.curriculos where periodo_id = p_periodo_id);

  -- matrículas de disciplinas canceladas deixam de valer
  update public.matriculas m
     set status = 'CANCELADA', cancelada_em = now()
    from public.disciplinas d
   where d.id = m.disciplina_id and d.status = 'CANCELADA' and m.status = 'ATIVA'
     and d.curriculo_id in (select id from public.curriculos where periodo_id = p_periodo_id);

  update public.periodos_matricula
     set encerrado = true
   where id = p_periodo_id;

  -- atualiza a cobrança de todos os alunos envolvidos
  for v_aluno in
    select distinct m.aluno_id
      from public.matriculas m
      join public.disciplinas d on d.id = m.disciplina_id
      join public.curriculos  c on c.id = d.curriculo_id
     where c.periodo_id = p_periodo_id
  loop
    perform public._recalcular_cobranca(v_aluno, p_periodo_id);
  end loop;

  select count(*) filter (where d.status = 'ATIVA'),
         count(*) filter (where d.status = 'CANCELADA')
    into v_ativas, v_canceladas
    from public.disciplinas d
    join public.curriculos c on c.id = d.curriculo_id
   where c.periodo_id = p_periodo_id;

  return json_build_object('ativas', v_ativas, 'canceladas', v_canceladas);
end;
$$;

-- Permissões das funções
revoke execute on function public._recalcular_cobranca(uuid, bigint) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.matricular(bigint, text)        from public, anon;
revoke execute on function public.cancelar_matricula(bigint)      from public, anon;
revoke execute on function public.notificar_cobranca(bigint)      from public, anon;
revoke execute on function public.encerrar_periodo(bigint)        from public, anon;
grant  execute on function public.matricular(bigint, text)        to authenticated;
grant  execute on function public.cancelar_matricula(bigint)      to authenticated;
grant  execute on function public.notificar_cobranca(bigint)      to authenticated;
grant  execute on function public.encerrar_periodo(bigint)        to authenticated;

-- ---------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------

alter table public.cursos             enable row level security;
alter table public.profiles           enable row level security;
alter table public.periodos_matricula enable row level security;
alter table public.curriculos         enable row level security;
alter table public.disciplinas        enable row level security;
alter table public.matriculas         enable row level security;
alter table public.cobrancas          enable row level security;

-- Perfis: cada um vê o próprio; professores são públicos (p/ listagem);
-- professor vê seus alunos; secretaria vê e edita todos.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
using (
  id = auth.uid()
  or tipo = 'PROFESSOR'
  or public.tipo_usuario() = 'SECRETARIA'
  or exists (
    select 1 from public.matriculas m
    join public.disciplinas d on d.id = m.disciplina_id
    where m.aluno_id = profiles.id and d.professor_id = auth.uid()
  )
);

drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
using (public.tipo_usuario() = 'SECRETARIA')
with check (public.tipo_usuario() = 'SECRETARIA');

-- Cadastros acadêmicos: leitura para autenticados, escrita só secretaria.
do $$
declare t text;
begin
  foreach t in array array['cursos', 'periodos_matricula', 'curriculos', 'disciplinas'] loop
    execute format('drop policy if exists %1$s_select on public.%1$s', t);
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (true)', t);
    execute format('drop policy if exists %1$s_secretaria on public.%1$s', t);
    execute format($p$create policy %1$s_secretaria on public.%1$s for all to authenticated
                     using (public.tipo_usuario() = 'SECRETARIA')
                     with check (public.tipo_usuario() = 'SECRETARIA')$p$, t);
  end loop;
end $$;

-- Matrículas: aluno vê as suas, professor as das suas disciplinas, secretaria todas.
-- Inserção/cancelamento apenas pelas funções matricular / cancelar_matricula.
drop policy if exists matriculas_select on public.matriculas;
create policy matriculas_select on public.matriculas for select to authenticated
using (
  aluno_id = auth.uid()
  or public.tipo_usuario() = 'SECRETARIA'
  or exists (select 1 from public.disciplinas d
              where d.id = matriculas.disciplina_id and d.professor_id = auth.uid())
);

-- Cobranças: aluno vê as suas, secretaria todas.
drop policy if exists cobrancas_select on public.cobrancas;
create policy cobrancas_select on public.cobrancas for select to authenticated
using (aluno_id = auth.uid() or public.tipo_usuario() = 'SECRETARIA');
