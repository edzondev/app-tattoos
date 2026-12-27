-- Los ajustes ya guardados no traen precios de realismo: parten de los de relleno
UPDATE `settings`
SET `data` = json_set(`data`, '$.pricing.table.realism', json(json_extract(`data`, '$.pricing.table.fill')))
WHERE json_extract(`data`, '$.pricing.table.realism') IS NULL;
