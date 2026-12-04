-- =====================================================================
--  Dados de exemplo (opcional). Execute DEPOIS do schema.sql.
--  Cria cursos, um período de matrículas aberto (hoje até +30 dias),
--  currículos e disciplinas. Professores são vinculados pelo sistema.
-- =====================================================================

insert into public.cursos (nome, creditos) values
  ('Engenharia de Software', 240),
  ('Ciência da Computação',  260)
on conflict (nome) do nothing;

insert into public.periodos_matricula (semestre, data_inicio, data_fim)
values ('2027/1', now() - interval '1 day', now() + interval '30 days')
on conflict (semestre) do nothing;

insert into public.curriculos (curso_id, periodo_id)
select c.id, p.id
  from public.cursos c cross join public.periodos_matricula p
 where p.semestre = '2027/1'
on conflict (curso_id, periodo_id) do nothing;

insert into public.disciplinas (curriculo_id, codigo, nome, creditos, valor)
select cur.id, d.codigo, d.nome, d.creditos, d.valor
  from public.curriculos cur
  join public.cursos c on c.id = cur.curso_id
  join public.periodos_matricula p on p.id = cur.periodo_id and p.semestre = '2027/1'
  join (values
    ('Engenharia de Software', 'ES101', 'Desenvolvimento de Interfaces Web', 4, 850.00),
    ('Engenharia de Software', 'ES102', 'Engenharia de Requisitos',          4, 850.00),
    ('Engenharia de Software', 'ES103', 'Modelagem de Software (UML)',       4, 850.00),
    ('Engenharia de Software', 'ES104', 'Banco de Dados',                    4, 850.00),
    ('Engenharia de Software', 'ES105', 'Algoritmos e Estruturas de Dados',  4, 850.00),
    ('Engenharia de Software', 'ES201', 'Optativa: Computação em Nuvem',     2, 420.00),
    ('Engenharia de Software', 'ES202', 'Optativa: UX Design',               2, 420.00),
    ('Engenharia de Software', 'ES203', 'Optativa: DevOps',                  2, 420.00),
    ('Ciência da Computação',  'CC101', 'Cálculo I',                         4, 900.00),
    ('Ciência da Computação',  'CC102', 'Matemática Discreta',               4, 900.00),
    ('Ciência da Computação',  'CC103', 'Programação Modular',               4, 900.00),
    ('Ciência da Computação',  'CC104', 'Arquitetura de Computadores',       4, 900.00),
    ('Ciência da Computação',  'CC201', 'Optativa: Inteligência Artificial', 2, 450.00)
  ) as d(curso, codigo, nome, creditos, valor) on d.curso = c.nome
on conflict (curriculo_id, codigo) do nothing;
