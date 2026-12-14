-- The booking function reserves "the booth" (app.resources). Nothing created it outside local test setup, so on a fresh
-- database every new booking failed with invalid:resource. Create the single booth if none exists (idempotent).
insert into app.resources (name)
select '360 photo booth' where not exists (select 1 from app.resources);
