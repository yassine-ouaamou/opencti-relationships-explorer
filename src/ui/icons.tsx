// One icon per type, mirroring OpenCTI's own ItemIcon mapping (OpenCTI is Apache-2.0).
// In OpenCTI every observable uses the same hexagon icon. See issue "Distinct icons for observable types".
import type { ElementType } from 'react';
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined';
import BiotechOutlined from '@mui/icons-material/BiotechOutlined';
import BugReportOutlined from '@mui/icons-material/BugReportOutlined';
import DescriptionOutlined from '@mui/icons-material/DescriptionOutlined';
import DiamondOutlined from '@mui/icons-material/DiamondOutlined';
import DomainOutlined from '@mui/icons-material/DomainOutlined';
import EventOutlined from '@mui/icons-material/EventOutlined';
import FlagOutlined from '@mui/icons-material/FlagOutlined';
import MapOutlined from '@mui/icons-material/MapOutlined';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import PublicOutlined from '@mui/icons-material/PublicOutlined';
import ReviewsOutlined from '@mui/icons-material/ReviewsOutlined';
import RouterOutlined from '@mui/icons-material/RouterOutlined';
import SecurityOutlined from '@mui/icons-material/SecurityOutlined';
import SourceOutlined from '@mui/icons-material/SourceOutlined';
import SpeakerNotesOutlined from '@mui/icons-material/SpeakerNotesOutlined';
import StorageOutlined from '@mui/icons-material/StorageOutlined';
import StreamOutlined from '@mui/icons-material/StreamOutlined';
import SubjectOutlined from '@mui/icons-material/SubjectOutlined';
import SurroundSoundOutlined from '@mui/icons-material/SurroundSoundOutlined';
import TaskAltOutlined from '@mui/icons-material/TaskAltOutlined';
import TranslateOutlined from '@mui/icons-material/TranslateOutlined';
import WebAssetOutlined from '@mui/icons-material/WebAssetOutlined';
import WifiTetheringOutlined from '@mui/icons-material/WifiTetheringOutlined';
import WorkspacesOutlined from '@mui/icons-material/WorkspacesOutlined';
import AccountMultipleOutline from 'mdi-material-ui/AccountMultipleOutline';
import Biohazard from 'mdi-material-ui/Biohazard';
import BriefcaseEditOutline from 'mdi-material-ui/BriefcaseEditOutline';
import BriefcaseEyeOutline from 'mdi-material-ui/BriefcaseEyeOutline';
import BriefcaseRemoveOutline from 'mdi-material-ui/BriefcaseRemoveOutline';
import BriefcaseSearchOutline from 'mdi-material-ui/BriefcaseSearchOutline';
import ChessKnight from 'mdi-material-ui/ChessKnight';
import CityVariantOutline from 'mdi-material-ui/CityVariantOutline';
import Fire from 'mdi-material-ui/Fire';
import HexagonOutline from 'mdi-material-ui/HexagonOutline';
import LaptopAccount from 'mdi-material-ui/LaptopAccount';
import LockPattern from 'mdi-material-ui/LockPattern';
import ProgressWrench from 'mdi-material-ui/ProgressWrench';
import ShieldCheckOutline from 'mdi-material-ui/ShieldCheckOutline';
import ShieldSearch from 'mdi-material-ui/ShieldSearch';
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
