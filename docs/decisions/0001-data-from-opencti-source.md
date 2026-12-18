# 0001: Data comes from OpenCTI source, latest `main` only

Decision: generate `schema.json` from `stixCoreRelationshipsMapping`; no hand-kept relationship list; no version picker in v1.
Why: the old app had 44 one-sided links, 2 name typos and 6 entities with no data, all from hand editing.
Consequence: a weekly sync PR shows what changed upstream. `schema.json` carries the OpenCTI commit SHA.
