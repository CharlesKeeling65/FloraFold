-- One isolated, finite invitation batch. Only hashes enter this script.
-- Use a single DO statement for atomic provisioning via the CloudBase CLI.
do $install$
begin
 create schema ff_post;
 revoke all on schema ff_post from public, anon, authenticated;
 create table ff_post.guard(
   singleton boolean primary key default true check(singleton),
   auth bytea not null, deadline bigint not null, paused boolean not null default false,
   bucket bigint, windows int not null default 0, reserve numeric not null default 0,
   today date, sends int not null default 0, bytes bigint not null default 0
 );
 insert into ff_post.guard(auth,deadline) values(decode('__AUTH__','hex'),__UNTIL__);
 create table ff_post.letters(
   id text primary key, qa boolean not null, started bigint, expires bigint,
   proof text, payload bytea, today date, reads int not null default 0,
   total int not null default 0, withdrawn boolean not null default false
 );
 insert into ff_post.letters(id,qa) values __VALUES__;
 revoke all on all tables in schema ff_post from public,anon,authenticated;
 alter table ff_post.guard enable row level security;
 alter table ff_post.letters enable row level security;
 execute $def$
 create function public.ff_trial_letter(p_secret text, p_op text, p_id text, p_proof text, p_body text, p_expires bigint)
 returns jsonb language plpgsql security definer set search_path = pg_catalog as $rpc$
 declare
   item ff_post.letters%rowtype;
   guardrow ff_post.guard%rowtype;
   utc_ms bigint;
   day_cn date;
   blob bytea;
   cost numeric;
 begin
   if (nullif(current_setting('request.jwt.claims',true),'')::jsonb ->> 'role') is distinct from 'anon'
      or p_secret is null or sha256(convert_to(p_secret,'UTF8')) is distinct from
        (select auth from ff_post.guard where singleton) then
     return jsonb_build_object('code',403);
   end if;
   if p_id is null or p_id !~ '^[a-f0-9]{32}$' then return jsonb_build_object('code',404); end if;
   -- Single-row serialization covers all instances, including concurrent retries.
   select * into strict guardrow from ff_post.guard where singleton for update;
   utc_ms := floor(extract(epoch from clock_timestamp())*1000);
   day_cn := (clock_timestamp() at time zone 'Asia/Shanghai')::date;
   update ff_post.letters set payload=null where payload is not null and expires<=utc_ms;
   select * into item from ff_post.letters where id=p_id for update;
   if not found then return jsonb_build_object('code',404); end if;
   if p_op='delete' then
      if p_proof is null or p_proof is distinct from item.proof then return jsonb_build_object('code',403); end if;
      update ff_post.letters set withdrawn=true,payload=null where id=p_id;
      return jsonb_build_object('code',204);
   end if;
   if item.withdrawn or item.expires<=utc_ms then return jsonb_build_object('code',410); end if;
   if guardrow.today is distinct from day_cn then
     update ff_post.guard set today=day_cn,sends=0,bytes=0 where singleton returning * into guardrow;
   end if;
   if guardrow.bucket is distinct from (utc_ms/300000) then
     -- Conservative admission units for an active PG window and one small worker.
     update ff_post.guard set bucket=utc_ms/300000,windows=windows+1,reserve=reserve+25
       where singleton returning * into guardrow;
   end if;
   if p_op='put' then
     if item.started is not null then
       if item.proof=p_proof then return jsonb_build_object('code',201,'expires',item.expires); end if;
       return jsonb_build_object('code',409);
     end if;
     if guardrow.paused or guardrow.reserve>=1100 or utc_ms>=guardrow.deadline
       then return jsonb_build_object('code',503); end if;
     if guardrow.sends>=5 then return jsonb_build_object('code',429); end if;
     if p_expires is null or p_expires<=utc_ms or p_expires>utc_ms+2592060000
       or p_proof is null or p_proof !~ '^[0-9a-f]{64}$' or p_body is null or length(p_body)>2097400
       then return jsonb_build_object('code',400); end if;
     blob := decode(p_body,'base64');
     if length(blob) not between 73 and 1572933 then return jsonb_build_object('code',413); end if;
     update ff_post.letters set started=utc_ms,expires=p_expires,payload=blob,proof=p_proof where id=p_id;
     update ff_post.guard set sends=sends+1,reserve=reserve+3 where singleton;
     return jsonb_build_object('code',201,'expires',p_expires);
   end if;
   if p_op is distinct from 'get' or item.payload is null then return jsonb_build_object('code',404); end if;
   if item.today is distinct from day_cn then item.reads:=0; end if;
   cost:=1+length(item.payload)*2.0/1000000;
   if item.reads>=10 or guardrow.bytes+length(item.payload)>52428800
       or guardrow.reserve+cost>1600 then return jsonb_build_object('code',429); end if;
   update ff_post.letters set reads=item.reads+1,total=total+1,today=day_cn where id=p_id;
   update ff_post.guard set bytes=bytes+length(item.payload),reserve=reserve+cost where singleton;
   return jsonb_build_object('code',200,'body',encode(item.payload,'base64'));
 end
 $rpc$ $def$;
 revoke all on function public.ff_trial_letter(text,text,text,text,text,bigint) from public,anon,authenticated;
 grant execute on function public.ff_trial_letter(text,text,text,text,text,bigint) to anon;
 notify pgrst,'reload schema';
end
$install$;
