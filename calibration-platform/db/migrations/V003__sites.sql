-- The two locations of the project. Instruments are loaded with `make seed SITE=...`.
insert into site (id, name) values
  ('holcim',   'Holcim CO2 capture and liquefaction'),
  ('fujairah', 'Fujairah CO2 injection')
on conflict (id) do nothing;
