import type { Property } from "@/api/properties";

export interface OwnerData {
  first_name: string;
  middle_name: string;
  last_name: string;
  gender: string;
  date_of_birth: string;
  phone: string;
  fayda_fin: string;
  nationality: string;
  marital_status: string;
  occupation: string;
  blood_group?: string;
  disability_status?: string;
  mother_name: string;
  birth_place: string;
  place_of_birth?: string;
  kebele: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  ownership_type: string;
  ownership_share: string;
  title_deed_number: string;
  land_holding_certificate_number: string;
  acquisition_method: string;
  work_email?: string;
  employee_id?: string;
  designation?: string;
  organization_name?: string;
  attached_resident_id?: string;
  external_kebele_id?: string;
  kebele_id_number?: string;
  previous_kebele_name?: string;
  commuter_home_city?: string;
  residency_scenario?: string;
  is_local_resident?: boolean;
  has_primary_domicile?: boolean;
  primary_property_id?: number;
  primary_property_code?: string;
  photo_path?: string;
  id_card_path?: string;
}

export interface OwnerFiles {
  photoFile: File | null;
  idCardFile: File | null;
  kebeleClearanceFile?: File | null;
  titleDeedFile: File | null;
  maritalStatusFile?: File | null;
  ownershipTypeFile?: File | null;
  acquisitionMethodFile?: File | null;
  appointmentLetterFile?: File | null;
}

export interface StakeholderFormProps {
  subtypeCode: string;
  propertyTypeId?: number | string;
  ownerEnabled: boolean;
  setOwnerEnabled: (v: boolean) => void;
  ownerDataList: OwnerData[];
  setOwnerDataList: React.Dispatch<React.SetStateAction<OwnerData[]>>;
  ownerFilesList: OwnerFiles[];
  setOwnerFilesList: React.Dispatch<React.SetStateAction<OwnerFiles[]>>;
  hasId: boolean;
  setHasId: (v: boolean) => void;
  selectedBlock: any;
  generatesResidencyLedger?: boolean;
}
