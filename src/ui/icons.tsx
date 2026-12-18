// One icon per type, mirroring OpenCTI's own ItemIcon mapping (OpenCTI is Apache-2.0).
// In OpenCTI every observable uses the same hexagon icon. See issue "Distinct icons for observable types".
import type { ElementType } from 'react';
import {
  AccountBalanceOutlined,
  BiotechOutlined,
  BugReportOutlined,
  DescriptionOutlined,
  DiamondOutlined,
  DomainOutlined,
  EventOutlined,
  FlagOutlined,
  MapOutlined,
  PersonOutlined,
  PlaceOutlined,
  PublicOutlined,
  ReviewsOutlined,
  RouterOutlined,
  SecurityOutlined,
  SourceOutlined,
  SpeakerNotesOutlined,
  StorageOutlined,
  StreamOutlined,
  SubjectOutlined,
  SurroundSoundOutlined,
  TaskAltOutlined,
  TranslateOutlined,
  WebAssetOutlined,
  WifiTetheringOutlined,
  WorkspacesOutlined,
} from '@mui/icons-material';
import {
  AccountMultipleOutline,
  Biohazard,
  BriefcaseEditOutline,
  BriefcaseEyeOutline,
  BriefcaseRemoveOutline,
  BriefcaseSearchOutline,
  ChessKnight,
  CityVariantOutline,
  Fire,
  HexagonOutline,
  LaptopAccount,
  LockPattern,
  ProgressWrench,
  ShieldCheckOutline,
  ShieldSearch,
} from 'mdi-material-ui';
import { schema } from '../data';

const entityIcons: Record<string, ElementType> = {
  'Administrative-Area': MapOutlined,
  'Attack-Pattern': LockPattern,
  Campaign: ChessKnight,
  'Case-Incident': BriefcaseEyeOutline,
  'Case-Rfi': BriefcaseSearchOutline,
  'Case-Rft': BriefcaseRemoveOutline,
  Channel: SurroundSoundOutlined,
  City: CityVariantOutline,
  Country: FlagOutlined,
  'Course-Of-Action': ProgressWrench,
  'Data-Component': SourceOutlined,
  'Data-Source': StreamOutlined,
  Event: EventOutlined,
  Feedback: BriefcaseEditOutline,
  Grouping: WorkspacesOutlined,
  Incident: Fire,
  Indicator: ShieldSearch,
  Individual: PersonOutlined,
  Infrastructure: RouterOutlined,
  'Intrusion-Set': DiamondOutlined,
  Language: TranslateOutlined,
  Malware: Biohazard,
  'Malware-Analysis': BiotechOutlined,
  Narrative: SpeakerNotesOutlined,
  Note: SubjectOutlined,
  'Observed-Data': WifiTetheringOutlined,
  Opinion: ReviewsOutlined,
  Organization: AccountBalanceOutlined,
  Position: PlaceOutlined,
  Region: PublicOutlined,
  Report: DescriptionOutlined,
  Sector: DomainOutlined,
  'Security-Coverage': ShieldCheckOutline,
  'Security-Coverage-Result': ShieldCheckOutline,
  SecurityPlatform: SecurityOutlined,
  System: StorageOutlined,
  Task: TaskAltOutlined,
  'Threat-Actor-Group': AccountMultipleOutline,
  'Threat-Actor-Individual': LaptopAccount,
  Tool: WebAssetOutlined,
  Vulnerability: BugReportOutlined,
};

/** The icon of a type, or undefined when the type has none (a test fails then). */
export function iconFor(type: string): ElementType | undefined {
  const t = schema.types.find((x) => x.name === type);
  if (t?.kind === 'observable') return HexagonOutline;
  return entityIcons[type];
}

/** Types that have no icon. Must stay empty. */
export const typesWithoutIcon = (): string[] => schema.types.filter((t) => !iconFor(t.name)).map((t) => t.name);

/** Observables that share the generic hexagon, as in OpenCTI. Listed so the gap stays visible. */
export const typesWithGenericIcon = (): string[] => schema.types.filter((t) => t.kind === 'observable').map((t) => t.name);
