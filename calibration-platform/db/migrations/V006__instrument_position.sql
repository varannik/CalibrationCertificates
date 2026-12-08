-- Where each instrument sits on its site's 3D plant model, pinned on the register page: metres in the site's own frame,
-- x and z along the ground, y up. Empty means not pinned yet; the model then places it round its area's equipment.
-- The register import (make seed) never writes these, so a reload keeps every pin.

alter table instrument add column pos_x double precision, add column pos_y double precision, add column pos_z double precision;
-- statement-break
alter table instrument add constraint instrument_position_whole
  check ((pos_x is null and pos_y is null and pos_z is null) or (pos_x is not null and pos_y is not null and pos_z is not null));
