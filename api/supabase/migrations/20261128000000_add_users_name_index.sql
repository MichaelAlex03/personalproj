
-- Creating index makes it so pagination query does not need to sort then 
-- go down and skip the offset rows. The index is already sorted you just pay at write time
-- instead of read
create index idx_pagination on public.users (first_name, last_name, id)