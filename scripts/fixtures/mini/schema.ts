import { A, B, DOM, IP, OBS } from './constants';
export const SDO = [A, B];
export const SCO = [DOM, IP];
schemaTypesDefinition.register('Stix-Domain-Object', SDO);
schemaTypesDefinition.register(OBS, SCO);
export const stixCoreRelationshipsMapping = {
  [`${A}_${B}`]: [{ name: 'uses', type: 'builtin' }],
  [`${A}_${OBS}`]: [{ name: 'related-obs', type: 'extended' }],
};
schemaRelationsRefDefinition.registerRelationsRef(DOM, [
  buildRelationRef(resolvesTo, (_: string, toType: string) => [IP].includes(toType)),
]);
const resolvesTo = { databaseName: 'obs_resolves-to', label: 'Resolves to', stixName: 'resolves_to_refs' };
export const checkStixCoreRelationshipMapping = (a: string, b: string, r: string): boolean => {
  if (r === 'related-to' || r === 'revoked-by') {
    return true;
  }
  return false;
};
