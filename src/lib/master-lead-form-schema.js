import {
  UserRound,
  Phone,
  Building2,
  MapPin,
  Globe2,
  Target,
  UserCheck,
  FilePenLine,
  PhoneCall,
  FileText,
  Calendar,
  Hash,
  Sliders,
  Globe,
  Tag,
  Sparkles,
  Layers,
  Box,
  Star,
  CheckSquare,
  DollarSign,
  Clock,
  Image as ImageIcon,
  FileUp,
  Mail,
  Activity,
  Briefcase,
  Folder,
} from 'lucide-react'
import { apiRequest } from './api.js'

export const FIELD_TYPES = [
  { id: 'Text', label: 'Text', desc: 'Single line text', icon: FileText },
  { id: 'Textarea', label: 'Textarea', desc: 'Multi-line text area', icon: FilePenLine },
  { id: 'Number', label: 'Number', desc: 'Numeric values', icon: Hash },
  { id: 'Currency', label: 'Currency', desc: 'Monetary values', icon: DollarSign },
  { id: 'Date', label: 'Date', desc: 'Calendar date picker', icon: Calendar },
  { id: 'DateTime', label: 'Date & Time', desc: 'Date and time picker', icon: Clock },
  { id: 'Select', label: 'Select / Dropdown', desc: 'Single select option list', icon: Sliders },
  { id: 'MultiSelect', label: 'Multi-Select', desc: 'Multiple selectable options', icon: Layers },
  { id: 'Phone', label: 'Phone', desc: 'Dial code + digits', icon: Phone },
  { id: 'Email', label: 'Email', desc: 'Validated email address', icon: Mail },
  { id: 'URL', label: 'URL', desc: 'Web link with protocol', icon: Globe },
  { id: 'Checkbox', label: 'Checkbox', desc: 'Boolean toggle / checkbox', icon: CheckSquare },
  { id: 'Radio', label: 'Radio Button', desc: 'Radio option selector', icon: Sliders },
  { id: 'File', label: 'File Upload', desc: 'Document / file attachment', icon: FileUp },
  { id: 'Image', label: 'Image Upload', desc: 'Photo / image attachment', icon: ImageIcon },
]

export const ICON_MAP = {
  UserRound,
  Phone,
  Building2,
  MapPin,
  Globe2,
  Target,
  UserCheck,
  FilePenLine,
  PhoneCall,
  FileText,
  Calendar,
  Hash,
  Sliders,
  Globe,
  Tag,
  Sparkles,
  Layers,
  Box,
  Star,
  CheckSquare,
  DollarSign,
  Clock,
  Image: ImageIcon,
  FileUp,
  Mail,
  Activity,
  Briefcase,
  Folder,
}

export function resolveIcon(iconName, defaultIcon = Folder) {
  if (!iconName) return defaultIcon
  if (typeof iconName !== 'string') return iconName
  return ICON_MAP[iconName] || defaultIcon
}

export const VALID_TONES = [
  'blue',
  'teal',
  'violet',
  'rose',
  'sky',
  'red',
  'orange',
  'gold',
  'emerald',
  'purple',
  'slate',
]

export const VALID_BACKEND_TONES = new Set(['blue', 'teal', 'violet', 'rose', 'sky', 'red', 'orange', 'gold'])

export function normalizeTone(tone) {
  if (tone === 'indigo' || tone === 'slate') return 'blue'
  if (tone === 'purple') return 'violet'
  if (tone === 'amber') return 'gold'
  if (VALID_BACKEND_TONES.has(tone)) return tone
  return 'blue'
}

export const DEFAULT_SYSTEM_CATEGORIES = [
  {
    id: 'person',
    key: 'person',
    name: 'Personal Information',
    title: 'Personal Information',
    description: 'Basic details about the lead.',
    icon: 'UserRound',
    tone: 'blue',
    order: 0,
    isSystem: false,
    isLocked: false,
    status: 'active',
  },
  {
    id: 'contact',
    key: 'contact',
    name: 'Contact Information',
    title: 'Contact Information',
    description: 'Reach out details for the lead.',
    icon: 'Phone',
    tone: 'teal',
    order: 1,
    isSystem: false,
    isLocked: false,
    status: 'active',
  },
  {
    id: 'company',
    key: 'company',
    name: 'Company Information',
    title: 'Company Information',
    description: 'Company and corporate registration details.',
    icon: 'Building2',
    tone: 'violet',
    order: 2,
    isSystem: false,
    isLocked: false,
    status: 'active',
  },
  {
    id: 'address',
    key: 'address',
    name: 'Address Information',
    title: 'Address Information',
    description: 'Location, street and geographic details.',
    icon: 'MapPin',
    tone: 'rose',
    order: 3,
    isSystem: false,
    isLocked: false,
    status: 'active',
  },
  {
    id: 'social',
    key: 'social',
    name: 'Social Media',
    title: 'Social Media',
    description: 'Online profiles and company websites.',
    icon: 'Globe2',
    tone: 'sky',
    order: 4,
    isSystem: false,
    isLocked: false,
    status: 'active',
  },
  {
    id: 'source',
    key: 'source',
    name: 'Lead Source',
    title: 'Lead Source',
    description: 'Acquisition channel and attribution.',
    icon: 'Target',
    tone: 'red',
    order: 5,
    isSystem: false,
    isLocked: false,
    status: 'active',
  },
  {
    id: 'assignment',
    key: 'assignment',
    name: 'Assignment Information',
    title: 'Assignment Information',
    description: 'Lead ownership and pipeline assignees.',
    icon: 'UserCheck',
    tone: 'blue',
    order: 6,
    isSystem: false,
    isLocked: false,
    status: 'active',
  },
  {
    id: 'additional',
    key: 'additional',
    name: 'Additional Information',
    title: 'Additional Information',
    description: 'Internal notes and client remarks.',
    icon: 'FilePenLine',
    tone: 'teal',
    order: 7,
    isSystem: false,
    isLocked: false,
    status: 'active',
  },
  {
    id: 'calling',
    key: 'calling',
    name: 'Calling Status',
    title: 'Calling Status',
    description: 'Call outcomes and telephone readiness.',
    icon: 'PhoneCall',
    tone: 'orange',
    order: 8,
    isSystem: false,
    isLocked: false,
    status: 'active',
  },
]

export const DEFAULT_SYSTEM_FIELDS = [
  // Person
  {
    id: 'lead_id',
    key: 'Lead ID',
    label: 'Lead ID',
    type: 'Text',
    categoryId: 'person',
    order: 0,
    required: true,
    placeholder: 'Generated automatically',
    helpText: 'Unique identifier for the lead',
    gridWidth: 'full',
    defaultValue: '',
    options: [],
    parentField: null,
    parentFieldId: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'full_name',
    key: 'Full Name',
    label: 'Full Name',
    type: 'Text',
    categoryId: 'person',
    order: 1,
    required: true,
    placeholder: 'e.g. Rajesh Kumar Sharma',
    helpText: 'Primary contact name',
    gridWidth: 'full',
    defaultValue: '',
    options: [],
    parentField: null,
    parentFieldId: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'first_name',
    key: 'First Name',
    label: 'First Name',
    type: 'Text',
    categoryId: 'person',
    order: 2,
    required: false,
    placeholder: 'e.g. Rajesh',
    helpText: 'First name of the lead',
    gridWidth: 'one-third',
    defaultValue: '',
    options: [],
    parentField: 'Full Name',
    parentFieldId: 'full_name',
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'middle_name',
    key: 'Middle Name',
    label: 'Middle Name',
    type: 'Text',
    categoryId: 'person',
    order: 3,
    required: false,
    placeholder: 'e.g. Kumar',
    helpText: 'Middle name of the lead',
    gridWidth: 'one-third',
    defaultValue: '',
    options: [],
    parentField: 'Full Name',
    parentFieldId: 'full_name',
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'last_name',
    key: 'Last Name',
    label: 'Last Name',
    type: 'Text',
    categoryId: 'person',
    order: 4,
    required: false,
    placeholder: 'e.g. Sharma',
    helpText: 'Surname of the lead',
    gridWidth: 'one-third',
    defaultValue: '',
    options: [],
    parentField: 'Full Name',
    parentFieldId: 'full_name',
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'gender',
    key: 'Gender',
    label: 'Gender',
    type: 'Select',
    categoryId: 'person',
    order: 5,
    required: false,
    placeholder: 'Select gender',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: ['Male', 'Female', 'Other', 'Prefer not to say'],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: true,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'status',
    key: 'Status',
    label: 'Status',
    type: 'Select',
    categoryId: 'person',
    order: 6,
    required: false,
    placeholder: 'Select status',
    helpText: 'Current lead pipeline stage',
    gridWidth: 'half',
    defaultValue: 'New',
    options: ['New', 'Contacted', 'In Progress', 'Qualified', 'Lost', 'Won'],
    parentField: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'special_date',
    key: 'Special Date',
    label: 'Special Date',
    type: 'Date',
    categoryId: 'person',
    order: 7,
    required: false,
    placeholder: '',
    helpText: 'Important milestones (Birthdays, Anniversaries)',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: true,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'added_on',
    key: 'Added On',
    label: 'Added On',
    type: 'Date',
    categoryId: 'person',
    order: 8,
    required: false,
    placeholder: '',
    helpText: 'Record creation date',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: false,
  },
  {
    id: 'local_time_date',
    key: 'Local Time & Date',
    label: 'Local Time & Date',
    type: 'DateTime',
    categoryId: 'person',
    order: 9,
    required: false,
    placeholder: '',
    helpText: 'Timestamp of the lead',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: false,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: false,
  },

  // Contact
  {
    id: 'email',
    key: 'Email',
    label: 'Email',
    type: 'Email',
    categoryId: 'contact',
    order: 0,
    required: false,
    placeholder: 'name@example.com',
    helpText: 'Primary contact email',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'contact',
    key: 'Contact',
    label: 'Contact',
    type: 'Phone',
    categoryId: 'contact',
    order: 1,
    required: false,
    placeholder: 'e.g. 9876543210',
    helpText: 'Primary telephone number',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },

  // Company
  {
    id: 'company_name',
    key: 'Company Name',
    label: 'Company Name',
    type: 'Text',
    categoryId: 'company',
    order: 0,
    required: false,
    placeholder: 'e.g. Tanishq Jewellers',
    helpText: 'Organization or firm name',
    gridWidth: 'full',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'business_category',
    key: 'Business Category',
    label: 'Business Category',
    type: 'Text',
    categoryId: 'company',
    order: 1,
    required: false,
    placeholder: 'e.g. Gold Jewellery Retailer',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'company_type',
    key: 'Company Type',
    label: 'Company Type',
    type: 'Select',
    categoryId: 'company',
    order: 2,
    required: false,
    placeholder: 'Select company type',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: ['Retailer', 'Wholesaler', 'Manufacturer', 'Exporter', 'Trader', 'Individual'],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: true,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'company_register_no',
    key: 'Company Register No',
    label: 'Company Register No',
    type: 'Text',
    categoryId: 'company',
    order: 3,
    required: false,
    placeholder: 'CIN / GSTIN / Trade Registration',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'tan_no',
    key: 'TAN No',
    label: 'TAN No',
    type: 'Text',
    categoryId: 'company',
    order: 4,
    required: false,
    placeholder: 'Tax Deduction Account Number',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },

  // Address
  {
    id: 'address',
    key: 'Address',
    label: 'Address',
    type: 'Text',
    categoryId: 'address',
    order: 0,
    required: false,
    placeholder: 'Full address line or paste text',
    helpText: 'Main address line',
    gridWidth: 'full',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'address_type',
    key: 'Address Type',
    label: 'Address Type',
    type: 'Select',
    categoryId: 'address',
    order: 1,
    required: false,
    placeholder: 'Select address type',
    helpText: '',
    gridWidth: 'half',
    defaultValue: 'Office',
    options: ['Office', 'Home', 'Showroom', 'Factory', 'Warehouse', 'Billing', 'Shipping'],
    parentField: 'Address',
    parentFieldId: 'address',
    conditionalRule: null,
    showInTable: false,
    isFilterable: true,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'street',
    key: 'Street',
    label: 'Street',
    type: 'Text',
    categoryId: 'address',
    order: 2,
    required: false,
    placeholder: 'e.g. Zaveri Bazaar',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: 'Address',
    parentFieldId: 'address',
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'area',
    key: 'Area',
    label: 'Area',
    type: 'Text',
    categoryId: 'address',
    order: 3,
    required: false,
    placeholder: 'e.g. Kalbadevi',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: 'Address',
    parentFieldId: 'address',
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'city',
    key: 'City',
    label: 'City',
    type: 'Text',
    categoryId: 'address',
    order: 4,
    required: false,
    placeholder: 'e.g. Mumbai',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: 'Address',
    parentFieldId: 'address',
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'state',
    key: 'State',
    label: 'State',
    type: 'Text',
    categoryId: 'address',
    order: 5,
    required: false,
    placeholder: 'e.g. Maharashtra',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: 'Address',
    parentFieldId: 'address',
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'country',
    key: 'Country',
    label: 'Country',
    type: 'Text',
    categoryId: 'address',
    order: 6,
    required: false,
    placeholder: 'e.g. India',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: 'Address',
    parentFieldId: 'address',
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'zip_code',
    key: 'Zip Code / Postal Code',
    label: 'Zip Code / Postal Code',
    type: 'Text',
    categoryId: 'address',
    order: 7,
    required: false,
    placeholder: 'e.g. 400002',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: 'Address',
    parentFieldId: 'address',
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },

  // Social
  {
    id: 'website',
    key: 'Website',
    label: 'Website',
    type: 'URL',
    categoryId: 'social',
    order: 0,
    required: false,
    placeholder: 'https://www.example.com',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'linkedin_url',
    key: 'LinkedIn URL',
    label: 'LinkedIn URL',
    type: 'URL',
    categoryId: 'social',
    order: 1,
    required: false,
    placeholder: 'https://linkedin.com/in/...',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'facebook_url',
    key: 'Facebook URL',
    label: 'Facebook URL',
    type: 'URL',
    categoryId: 'social',
    order: 2,
    required: false,
    placeholder: 'https://facebook.com/...',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'instagram_url',
    key: 'Instagram URL',
    label: 'Instagram URL',
    type: 'URL',
    categoryId: 'social',
    order: 3,
    required: false,
    placeholder: 'https://instagram.com/...',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'twitter_url',
    key: 'Twitter / X URL',
    label: 'Twitter / X URL',
    type: 'URL',
    categoryId: 'social',
    order: 4,
    required: false,
    placeholder: 'https://x.com/...',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },

  // Lead Source
  {
    id: 'source',
    key: 'Source',
    label: 'Source',
    type: 'Select',
    categoryId: 'source',
    order: 0,
    required: false,
    placeholder: 'Select lead origin',
    helpText: 'Where this contact came from',
    gridWidth: 'half',
    defaultValue: 'Direct Inquiry',
    options: [
      'Direct Inquiry',
      'Website',
      'WhatsApp',
      'Google Maps',
      'Referral',
      'Trade Exhibition',
      'Instagram',
      'Walk-in',
      'Justdial',
      'IndiaMART',
    ],
    parentField: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'whatsapp',
    key: 'WhatsApp',
    label: 'WhatsApp',
    type: 'Phone',
    categoryId: 'source',
    order: 1,
    required: false,
    placeholder: 'e.g. 9876543210',
    helpText: 'Direct WhatsApp chat contact',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },

  // Assignment
  {
    id: 'assigned_to',
    key: 'Assigned To',
    label: 'Assigned To',
    type: 'Text',
    categoryId: 'assignment',
    order: 0,
    required: false,
    placeholder: 'Select sales representative',
    helpText: 'Lead owner',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'assigned_by',
    key: 'Assigned By',
    label: 'Assigned By',
    type: 'Text',
    categoryId: 'assignment',
    order: 1,
    required: false,
    placeholder: 'Manager or assigner',
    helpText: '',
    gridWidth: 'half',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: true,
    isSearchable: false,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },

  // Additional
  {
    id: 'notes',
    key: 'Notes',
    label: 'Notes',
    type: 'Textarea',
    categoryId: 'additional',
    order: 0,
    required: false,
    placeholder: 'Important background notes or context...',
    helpText: '',
    gridWidth: 'full',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
  {
    id: 'remarks',
    key: 'Remarks',
    label: 'Remarks',
    type: 'Textarea',
    categoryId: 'additional',
    order: 1,
    required: false,
    placeholder: 'Customer preferences or next steps...',
    helpText: '',
    gridWidth: 'full',
    defaultValue: '',
    options: [],
    parentField: null,
    conditionalRule: null,
    showInTable: false,
    isFilterable: false,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },

  // Calling
  {
    id: 'calling_status',
    key: 'Calling Status',
    label: 'Calling Status',
    type: 'Select',
    categoryId: 'calling',
    order: 0,
    required: false,
    placeholder: 'Select call disposition',
    helpText: 'Last call outcome',
    gridWidth: 'half',
    defaultValue: 'Pending',
    options: ['Pending', 'Connected', 'Busy', 'Interested', 'Not Interested', 'Call Back', 'Switch Off'],
    parentField: null,
    conditionalRule: null,
    showInTable: true,
    isFilterable: true,
    isSearchable: true,
    isSystem: true,
    isLocked: false,
    status: 'active',
    selected: true,
  },
]

export const SCHEMA_CACHE_KEY = 'hcj-lead-form-schema-cache-v2'
export const PUBLISHED_SCHEMA_CACHE_KEY = 'hcj-lead-form-published-schema-cache-v2'

export function generateFieldKey(label = '') {
  const clean = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return clean || `field_${Date.now().toString(36)}`
}

export function generateCategoryId(title = '') {
  const clean = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return clean ? `cat-${clean}` : `cat-${Date.now().toString(36)}`
}

/**
 * Cycle prevention helper: returns a Set of all field IDs that are descendants
 * of the given field ID.
 */
export function getDescendantFieldIds(targetFieldIdOrKey, allFields = []) {
  const descendants = new Set()
  if (!targetFieldIdOrKey) return descendants

  const targetField = allFields.find(
    (f) => f.id === targetFieldIdOrKey || f.key === targetFieldIdOrKey || f.label === targetFieldIdOrKey
  )
  const targetIdentifiers = new Set([
    targetFieldIdOrKey,
    targetField?.id,
    targetField?.key,
    targetField?.label,
  ].filter(Boolean))

  let added = true
  while (added) {
    added = false
    for (const f of allFields) {
      if (!f.parentField) continue
      const parentIsDescendant =
        targetIdentifiers.has(f.parentField) || descendants.has(f.parentField)
      if (parentIsDescendant) {
        if (!descendants.has(f.id)) {
          descendants.add(f.id)
          if (f.key) descendants.add(f.key)
          if (f.label) descendants.add(f.label)
          added = true
        }
      }
    }
  }

  return descendants
}

/**
 * Checks whether a child field is visible based on its conditional rule and current form values.
 */
export function isFieldVisible(field, values = {}, allFields = []) {
  if (!field) return false
  if (field.status === 'archived') return false

  const rawParent = field.parentField || field.parentFieldId

  // If there's no conditional rule, check if parent is visible
  if (!field.conditionalRule || !field.conditionalRule.parentField) {
    if (rawParent) {
      const parent = allFields.find(
        (f) => f.key === rawParent || f.id === rawParent || f.label === rawParent
      )
      if (parent) {
        return isFieldVisible(parent, values, allFields)
      }
    }
    return true
  }

  const { parentField, operator = 'equals', value: targetVal = '' } = field.conditionalRule

  // Check parent's visibility first (recursive)
  const parent = allFields.find(
    (f) => f.key === parentField || f.id === parentField || f.label === parentField
  )
  if (parent && !isFieldVisible(parent, values, allFields)) {
    return false
  }

  // Get current value of the parent
  const parentVal =
    values[parentField] ??
    (parent ? (values[parent.id] ?? values[parent.key] ?? values[parent.label] ?? '') : '')

  const currentStr = String(parentVal ?? '').trim().toLowerCase()
  const targetStr = String(targetVal ?? '').trim().toLowerCase()

  if (operator === 'equals') {
    return currentStr === targetStr
  }
  if (operator === 'not_equals') {
    return currentStr !== targetStr
  }
  if (operator === 'contains') {
    return currentStr.includes(targetStr)
  }
  if (operator === 'is_not_empty') {
    return currentStr.length > 0
  }
  if (operator === 'is_empty') {
    return currentStr.length === 0
  }

  return true
}

/**
 * Recursively clears values of child fields that have become invisible.
 */
export function purgeHiddenChildValues(values = {}, allFields = []) {
  const cleanValues = { ...values }
  let changed = false

  for (const f of allFields) {
    if (f.parentField || f.conditionalRule) {
      const visible = isFieldVisible(f, cleanValues, allFields)
      if (!visible) {
        const keys = [f.id, f.key, f.label].filter(Boolean)
        for (const k of keys) {
          if (cleanValues[k] !== undefined && cleanValues[k] !== '') {
            delete cleanValues[k]
            changed = true
          }
        }
      }
    }
  }

  return { values: cleanValues, changed }
}

/**
 * Creates a standard full default schema
 */
export function createDefaultSchema() {
  const fields = DEFAULT_SYSTEM_FIELDS.map((f) => ({ ...f, isLocked: false }))
  const categories = DEFAULT_SYSTEM_CATEGORIES.map((c) => ({
    ...c,
    isLocked: false,
    fields: fields.filter((f) => f.categoryId === c.id),
  }))
  return {
    version: 1,
    status: 'published',
    publishedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    categories,
    fields,
  }
}

/**
 * Normalizes any schema (loaded from backend or legacy config) into full rich schema structure.
 */
export function normalizeSchema(raw) {
  if (!raw || typeof raw !== 'object') {
    return createDefaultSchema()
  }

  const defaultSchema = createDefaultSchema()

  // 1. Categories
  const defaultCategoryById = new Map(defaultSchema.categories.map((c) => [c.id, c]))
  const defaultFieldMap = new Map()
  defaultSchema.fields.forEach((df) => {
    if (df.id) defaultFieldMap.set(df.id, df)
    if (df.key) defaultFieldMap.set(df.key, df)
    if (df.label) defaultFieldMap.set(df.label, df)
    if (df.id) defaultFieldMap.set(df.id.toLowerCase(), df)
    if (df.key) defaultFieldMap.set(df.key.toLowerCase(), df)
    if (df.label) defaultFieldMap.set(df.label.toLowerCase(), df)
    const norm = String(df.label || df.key || '').toLowerCase().replace(/[\s_-]+/g, '')
    if (norm) defaultFieldMap.set(norm, df)
  })

  const mergedCategories = []
  const allRawFields = []

  // Check if raw has categories with nested fields (Versioned Backend format)
  if (Array.isArray(raw.categories) && raw.categories.length > 0) {
    raw.categories.forEach((cat, catIdx) => {
      if (!cat) return
      const catId = cat.id || `category_${catIdx}`
      const defCat = defaultCategoryById.get(catId) || (cat.key ? defaultSchema.categories.find((c) => c.key && c.key === cat.key) : null)
      const catName = (cat.name || cat.title || (defCat ? defCat.name : 'Category')).trim()

      mergedCategories.push({
        id: catId,
        key: cat.key || catId,
        name: catName,
        title: catName,
        description: cat.description || (defCat ? defCat.description : ''),
        icon: cat.icon || (defCat ? defCat.icon : 'Folder'),
        tone: normalizeTone(cat.tone || (defCat ? defCat.tone : 'blue')),
        order: typeof cat.order === 'number' ? cat.order : catIdx,
        isSystem: false,
        isLocked: false,
        status: cat.status || 'active',
      })

      // Collect nested fields from this category if present
      if (Array.isArray(cat.fields)) {
        cat.fields.forEach((f, fIdx) => {
          if (!f) return
          const fieldObj = typeof f === 'string' ? { label: f, name: f } : f
          allRawFields.push({
            ...fieldObj,
            categoryId: catId,
            categoryName: catName,
            order: typeof fieldObj.order === 'number' ? fieldObj.order : fIdx,
          })
        })
      }
    })
  } else {
    mergedCategories.push(...defaultSchema.categories)
  }

  // Also include any fields passed directly in raw.fields
  if (Array.isArray(raw.fields)) {
    raw.fields.forEach((f) => {
      if (!f) return
      const fieldObj = typeof f === 'string' ? { label: f, name: f } : f
      const alreadyIncluded = allRawFields.some((item) => (fieldObj.id && item.id === fieldObj.id) || (fieldObj.key && item.key === fieldObj.key) || (fieldObj.label && item.label === fieldObj.label))
      if (!alreadyIncluded) {
        allRawFields.push(fieldObj)
      }
    })
  }

  // If no fields found at all, fall back to default system fields
  if (allRawFields.length === 0) {
    allRawFields.push(...defaultSchema.fields)
  }

  // Normalize all fields into uniform rich objects
  const mergedFields = allRawFields.map((f, idx) => {
    const fNorm = String(f.label || f.name || f.key || f.id || '').toLowerCase().replace(/[\s_-]+/g, '')
    const defField =
      defaultFieldMap.get(f.id) ||
      defaultFieldMap.get(f.key) ||
      defaultFieldMap.get(f.label) ||
      defaultFieldMap.get(f.name) ||
      defaultFieldMap.get(f.id?.toLowerCase()) ||
      defaultFieldMap.get(f.key?.toLowerCase()) ||
      defaultFieldMap.get(f.label?.toLowerCase()) ||
      defaultFieldMap.get(fNorm)
    const isSystem = Boolean(defField ? defField.isSystem : f.isSystem)
    const rawType = (f.type || (defField ? defField.type : 'text')).toString()
    // Map backend lowercase type to UI display label
    let uiType = 'Text'
    const foundType = FIELD_TYPES.find((ft) => ft.id.toLowerCase() === rawType.toLowerCase())
    if (foundType) {
      uiType = foundType.id
    }

    // Normalized options: support array of strings OR array of { id, label, value, active }
    let normalizedOptions = []
    if (Array.isArray(f.options)) {
      normalizedOptions = f.options.map((opt, oIdx) => {
        if (typeof opt === 'string') {
          return { id: `opt_${oIdx}`, label: opt, value: opt, active: true }
        }
        return {
          id: opt.id || `opt_${oIdx}`,
          label: opt.label ?? opt.value ?? '',
          value: opt.value ?? opt.label ?? '',
          active: opt.active !== false,
        }
      })
    } else if (defField && Array.isArray(defField.options)) {
      normalizedOptions = defField.options
    }

    // Determine layout / gridWidth
    const layout = f.layout || f.gridWidth || 'half'
    const gridWidth = layout === 'one-third' ? 'one-third' : layout === 'half' ? 'half' : 'full'

    // Determine parent / conditional rule
    let parentFieldId = f.parentFieldId || (defField ? (defField.parentFieldId || defField.parentField) : null) || null
    let parentField = f.parentField || (defField ? (defField.parentField || defField.parentFieldId) : null) || parentFieldId

    // Ensure well-known subfields always have parent resolved
    if (!parentFieldId && !parentField) {
      const isNameSubfield = /^(first\s*name|middle\s*name|last\s*name)$/i.test(f.label || f.name || f.key || f.id || '')
      if (isNameSubfield) {
        parentFieldId = 'full_name'
        parentField = 'Full Name'
      }
      const isAddressSubfield = /^(street|apartment|suite|city|state|zip|postal|country|latitude|longitude)/i.test(f.label || f.name || f.key || f.id || '')
      if (isAddressSubfield) {
        parentFieldId = 'address'
        parentField = 'Address'
      }
    }
    let conditionalRule = null
    if (f.visibilityRule) {
      conditionalRule = {
        enabled: true,
        parentField: f.visibilityRule.fieldId,
        operator: f.visibilityRule.operator === 'notEquals' ? 'not_equals' : f.visibilityRule.operator === 'includes' ? 'contains' : f.visibilityRule.operator || 'equals',
        value: f.visibilityRule.value ?? '',
      }
    } else if (f.conditionalRule) {
      conditionalRule = f.conditionalRule
    }

    const fieldLabel = f.label || f.name || f.key || 'Field'

    return {
      id: f.id || `field_${idx}`,
      key: f.key || (fieldLabel ? fieldLabel.toLowerCase().replace(/[^a-z0-9_]+/g, '_') : `field_${idx}`),
      label: fieldLabel,
      name: fieldLabel,
      type: uiType,
      rawType: rawType.toLowerCase(),
      categoryId: f.categoryId || (defField ? defField.categoryId : null) || mergedCategories[0]?.id || 'person',
      categoryName: f.categoryName || (defField ? defField.categoryName : null) || '',
      order: typeof f.order === 'number' ? f.order : idx,
      required: Boolean(f.required),
      placeholder: f.placeholder || '',
      helpText: f.helpText || '',
      gridWidth,
      layout: gridWidth,
      defaultValue: f.defaultValue ?? '',
      options: normalizedOptions,
      parentFieldId,
      parentField,
      conditionalRule,
      visibilityRule: f.visibilityRule || null,
      showInForm: typeof f.showInForm === 'boolean'
        ? f.showInForm
        : (typeof f.selected === 'boolean' ? f.selected : true),
      selected: typeof f.selected === 'boolean'
        ? f.selected
        : (typeof f.showInForm === 'boolean' ? f.showInForm : true),
      showInTable: Boolean(f.showInTable),
      isFilterable: f.filterable !== false && f.isFilterable !== false,
      isSearchable: f.searchable !== false && f.isSearchable !== false,
      isSystem,
      isLocked: false,
      status: f.status || 'active',
      validation: f.validation || {},
    }
  })

  // Ensure system categories exist
  for (const defCat of defaultSchema.categories) {
    if (!mergedCategories.some((c) => c.id === defCat.id || c.name.toLowerCase() === defCat.name.toLowerCase())) {
      mergedCategories.push(defCat)
    }
  }

  // Populate fields on every category and ensure no locks
  mergedCategories.forEach((cat) => {
    cat.isLocked = false
    cat.isSystem = false
    cat.title = cat.title || cat.name || 'Category'
    cat.name = cat.name || cat.title
    const catIdNorm = String(cat.id || '').toLowerCase()
    const catKeyNorm = String(cat.key || '').toLowerCase()
    const catNameNorm = String(cat.name || '').toLowerCase()

    cat.fields = mergedFields.filter((f) => {
      const fCatId = String(f.categoryId || '').toLowerCase()
      const fCatName = String(f.categoryName || '').toLowerCase()
      if (fCatId && (fCatId === catIdNorm || fCatId === catKeyNorm)) return true
      if (fCatName && fCatName === catNameNorm) return true

      // Friendly fallback category matches
      if ((catIdNorm.includes('person') || catKeyNorm.includes('person')) && (fCatId.includes('person') || fCatId === 'system_category_person')) return true
      if ((catIdNorm.includes('contact') || catKeyNorm.includes('contact')) && (fCatId.includes('contact') || fCatId === 'system_category_contact')) return true
      if ((catIdNorm.includes('company') || catKeyNorm.includes('company')) && (fCatId.includes('company') || fCatId === 'system_category_company')) return true
      if ((catIdNorm.includes('address') || catKeyNorm.includes('address')) && (fCatId.includes('address') || fCatId === 'system_category_address')) return true
      if ((catIdNorm.includes('social') || catKeyNorm.includes('social')) && (fCatId.includes('social') || fCatId === 'system_category_social')) return true
      if ((catIdNorm.includes('source') || catKeyNorm.includes('source')) && (fCatId.includes('source') || fCatId === 'system_category_source')) return true
      if ((catIdNorm.includes('assign') || catKeyNorm.includes('assign')) && (fCatId.includes('assign') || fCatId === 'system_category_assignment')) return true
      if ((catIdNorm.includes('call') || catKeyNorm.includes('call')) && (fCatId.includes('call') || fCatId === 'system_category_calling')) return true
      if ((catIdNorm.includes('custom') || catIdNorm.includes('addition') || catKeyNorm.includes('custom')) && (fCatId.includes('custom') || fCatId.includes('addition') || fCatId === 'system_category_custom')) return true

      return false
    })
  })

  return {
    version: raw.version || raw.currentPublishedVersion || 1,
    revision: typeof raw.revision === 'number' ? raw.revision : 0,
    draftVersion: raw.draftVersion || raw.version || 1,
    currentPublishedVersion: raw.currentPublishedVersion || raw.version || 1,
    status: raw.status || 'published',
    publishedAt: raw.publishedAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
    categories: mergedCategories,
    fields: mergedFields,
  }
}

/**
 * Builds the backend-ready schema payload for PUT /api/lead-form/draft
 */
export function sanitizeValidationConstraints(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const clean = {}
  if (typeof v.minLength === 'number' && Number.isInteger(v.minLength) && v.minLength >= 0 && v.minLength <= 10000) clean.minLength = v.minLength
  if (typeof v.maxLength === 'number' && Number.isInteger(v.maxLength) && v.maxLength >= 0 && v.maxLength <= 10000) clean.maxLength = v.maxLength
  if (typeof v.min === 'number' && Number.isFinite(v.min)) clean.min = v.min
  if (typeof v.max === 'number' && Number.isFinite(v.max)) clean.max = v.max
  if (typeof v.pattern === 'string' && v.pattern.trim() && /^[a-zA-Z0-9 _@.\-^$\\[\]{}+?]+$/.test(v.pattern.trim()) && v.pattern.length <= 150) {
    clean.pattern = v.pattern.trim()
  }
  return clean
}

export function buildBackendDraftSchema(schema) {
  const normalized = normalizeSchema(schema)
  return {
    categories: normalized.categories.map((c, catIdx) => {
      // Keep the fields attached to the category as the source of truth.  A
      // category id can be normalized by the API (for example `person` vs a
      // system-category id), so filtering only the flattened list can produce
      // an empty/incomplete category payload.  That was causing selected
      // fields to disappear after Save & Publish in the CRM lead form.
      const catFields = Array.isArray(c.fields) && c.fields.length
        ? c.fields
        : (normalized.fields || []).filter((f) => (
          f.categoryId === c.id || f.categoryKey === c.key
        ))
      return {
        id: c.id,
        key: c.key || c.id,
        name: c.name,
        description: c.description || '',
        icon: c.icon || '',
        tone: normalizeTone(c.tone),
        order: typeof c.order === 'number' ? c.order : catIdx,
        isSystem: Boolean(c.isSystem),
        isLocked: Boolean(c.isLocked),
        status: c.status || 'active',
        fields: catFields.map((f, fIdx) => {
          // Resolve parentFieldId - must be an actual field id within the same category
          let resolvedParentId = null
          const rawParent = f.parentFieldId || f.parentField
          if (rawParent) {
            const parentObj = catFields.find(
              (p) => (p.id === rawParent || p.key === rawParent || p.label === rawParent || (p.name && p.name === rawParent)) && p.id !== f.id
            )
            if (parentObj) {
              resolvedParentId = parentObj.id
            }
          }

          // Resolve visibilityRule
          let resolvedVisibility = null
          if (f.visibilityRule) {
            resolvedVisibility = f.visibilityRule
          } else if (f.conditionalRule && f.conditionalRule.enabled) {
            let ruleFieldId = f.conditionalRule.parentField || resolvedParentId
            const ruleParentObj = normalized.fields.find(
              (p) => p.id === ruleFieldId || p.key === ruleFieldId || p.label === ruleFieldId
            )
            if (ruleParentObj) ruleFieldId = ruleParentObj.id

            const op = f.conditionalRule.operator
            const backendOp = op === 'not_equals' ? 'notEquals' : op === 'contains' ? 'includes' : op || 'equals'

            resolvedVisibility = {
              fieldId: ruleFieldId,
              operator: backendOp,
              value: f.conditionalRule.value ?? '',
            }
          }

          const rawType = (f.rawType || f.type || 'text').toString().toLowerCase()

          return {
            id: f.id,
            key: f.key,
            label: f.label,
            type: rawType,
            required: f.label === 'Full Name' ? true : Boolean(f.required),
            placeholder: f.placeholder || '',
            helpText: f.helpText || '',
            defaultValue: f.defaultValue || null,
            options: ['select', 'radio', 'multiselect'].includes(rawType)
              ? (f.options || []).map((opt, oIdx) => ({
                  id: opt.id || `opt_${oIdx}`,
                  label: typeof opt === 'string' ? opt : opt.label ?? opt.value ?? '',
                  value: typeof opt === 'string' ? opt : opt.value ?? opt.label ?? '',
                  order: typeof opt.order === 'number' ? opt.order : oIdx,
                  active: opt.active !== false,
                }))
              : [],
            validation: sanitizeValidationConstraints(f.validation),
            layout: f.layout === 'third' || f.layout === '1/3' || f.gridWidth === 'one-third' || f.gridWidth === '1/3' ? 'third' : (f.layout === 'half' || f.gridWidth === 'half' ? 'half' : 'full'),
            order: typeof f.order === 'number' ? f.order : fIdx,
            parentFieldId: resolvedParentId,
            visibilityRule: resolvedVisibility,
            showInForm: typeof f.showInForm === 'boolean'
              ? f.showInForm
              : (typeof f.selected === 'boolean' ? f.selected : true),
            showInTable: Boolean(f.showInTable),
            filterable: f.filterable !== false && f.isFilterable !== false,
            searchable: f.searchable !== false && f.isSearchable !== false,
            isSystem: Boolean(f.isSystem),
            isLocked: Boolean(f.isLocked),
            status: f.status || 'active',
          }
        }),
      }
    }),
  }
}

/**
 * Cached schema fallback helpers
 */
export function getCachedSchema(publishedOnly = false) {
  try {
    const key = publishedOnly ? 'hcj_published_lead_form_schema' : 'hcj_lead_form_schema'
    const raw = localStorage.getItem(key)
    if (raw) return normalizeSchema(JSON.parse(raw))
  } catch {}
  return null
}

export function setCachedSchema(schema, isPublished = false) {
  try {
    const key = isPublished ? 'hcj_published_lead_form_schema' : 'hcj_lead_form_schema'
    localStorage.setItem(key, JSON.stringify(normalizeSchema(schema)))
  } catch {}
}

/**
 * Loads the active draft schema from GET /api/lead-form/draft
 */
export async function loadDraftSchema() {
  const res = await apiRequest('/lead-form/draft')
  if (!res?.success || !res?.schema) {
    throw new Error(res?.message || 'Failed to load lead form draft schema')
  }

  const normalized = normalizeSchema(res.schema)
  return {
    schema: normalized,
    revision: typeof res.revision === 'number' ? res.revision : 0,
    draftVersion: res.draftVersion || 1,
    currentPublishedVersion: res.currentPublishedVersion || 1,
  }
}

/**
 * Loads published schema from GET /api/lead-form (or historical ?version=N)
 */
export async function loadPublishedSchema(version = null) {
  const url = version !== null && version !== undefined && version !== '' ? `/lead-form?version=${version}` : '/lead-form'
  const res = await apiRequest(url)
  if (!res?.success || !res?.schema) {
    throw new Error(res?.message || 'Failed to load published lead form schema')
  }

  const normalized = normalizeSchema(res.schema)
  return {
    schema: normalized,
    version: res.version || 1,
  }
}

/**
 * Backward compatibility alias for fetchLeadFormSchema
 */
export async function fetchLeadFormSchema({ publishedOnly = false, version = null } = {}) {
  try {
    if (publishedOnly || version !== null) {
      const res = await loadPublishedSchema(version)
      return res.schema
    }
    const res = await loadDraftSchema()
    return res.schema
  } catch (err) {
    console.warn('[Schema] Backend fetch failed, using default schema:', err.message)
    return createDefaultSchema()
  }
}

/**
 * Saves draft schema via PUT /api/lead-form/draft
 */
export async function saveLeadFormDraft(revision, schema) {
  const payload = {
    revision,
    schema: buildBackendDraftSchema(schema),
  }

  const res = await apiRequest('/lead-form/draft', {
    method: 'PUT',
    body: payload,
  })

  if (!res?.success) {
    throw new Error(res?.message || 'Failed to save draft schema')
  }

  const normalized = normalizeSchema(res.schema)
  window.dispatchEvent(new Event('lead-schema-changed'))

  return {
    success: true,
    schema: normalized,
    revision: res.revision,
    draftVersion: res.draftVersion,
  }
}

/**
 * Publishes the draft schema via POST /api/lead-form/publish
 */
export async function publishLeadFormSchema(revision) {
  const res = await apiRequest('/lead-form/publish', {
    method: 'POST',
    body: { revision },
  })

  if (!res?.success) {
    throw new Error(res?.message || 'Failed to publish lead form schema')
  }

  const normalized = normalizeSchema(res.schema)
  window.dispatchEvent(new Event('lead-schema-changed'))
  window.dispatchEvent(new Event('lead-schema-published'))
  window.dispatchEvent(new Event('lead-headers-changed'))

  return {
    success: true,
    version: res.version,
    schema: normalized,
    revision: res.revision,
  }
}

/**
 * Create custom category via POST /api/lead-form/categories
 */
export async function createCategoryApi(revision, { name, description = '', icon = 'Folder', tone = 'blue' }) {
  const res = await apiRequest('/lead-form/categories', {
    method: 'POST',
    body: {
      revision,
      name,
      description,
      icon,
      tone: normalizeTone(tone),
    },
  })
  return {
    success: true,
    schema: normalizeSchema(res.schema),
    revision: res.revision,
    draftVersion: res.draftVersion,
    item: res.item,
  }
}

/**
 * Update custom category via PATCH /api/leads/categories/:categoryId
 */
export async function updateCategoryApi(revision, categoryId, { name, description, icon, tone }) {
  const body = { revision }
  if (name !== undefined) body.name = name.trim()
  if (description !== undefined) body.description = description
  if (icon !== undefined) body.icon = icon
  if (tone !== undefined) body.tone = normalizeTone(tone)

  const res = await apiRequest(`/leads/categories/${categoryId}`, {
    method: 'PATCH',
    body,
  })
  return {
    success: true,
    schema: normalizeSchema(res.schema),
    revision: res.revision,
    draftVersion: res.draftVersion,
  }
}

/**
 * Archive custom category via DELETE /api/leads/categories/:categoryId
 */
export async function archiveCategoryApi(revision, categoryId) {
  const res = await apiRequest(`/leads/categories/${categoryId}`, {
    method: 'DELETE',
    body: { revision },
  })
  return {
    success: true,
    schema: normalizeSchema(res.schema),
    revision: res.revision,
    draftVersion: res.draftVersion,
  }
}

/**
 * Create custom field via POST /api/lead-form/fields
 */
export async function createFieldApi(revision, fieldData) {
  const rawType = (fieldData.type || 'text').toString().toLowerCase()

  // Format options
  let options = undefined
  if (Array.isArray(fieldData.options) && fieldData.options.length > 0) {
    options = fieldData.options.map((opt) => (typeof opt === 'string' ? opt : opt.label ?? opt.value ?? ''))
  }

  const payload = {
    revision,
    categoryId: fieldData.categoryId,
    label: fieldData.label,
    type: rawType,
    required: Boolean(fieldData.required),
    placeholder: fieldData.placeholder || '',
    helpText: fieldData.helpText || '',
    defaultValue: fieldData.defaultValue || undefined,
    layout: fieldData.layout === 'third' || fieldData.layout === '1/3' || fieldData.gridWidth === 'one-third' || fieldData.gridWidth === '1/3' ? 'third' : (fieldData.layout === 'half' || fieldData.gridWidth === 'half' ? 'half' : 'full'),
    showInForm: fieldData.showInForm !== false,
    showInTable: Boolean(fieldData.showInTable),
    filterable: fieldData.filterable !== false && fieldData.isFilterable !== false,
    searchable: fieldData.searchable !== false && fieldData.isSearchable !== false,
    options,
  }

  if (fieldData.parentFieldId) {
    payload.parentFieldId = fieldData.parentFieldId
  }

  if (fieldData.visibilityRule) {
    payload.visibilityRule = fieldData.visibilityRule
  } else if (fieldData.conditionalRule && fieldData.conditionalRule.enabled && fieldData.conditionalRule.parentField) {
    const op = fieldData.conditionalRule.operator
    payload.visibilityRule = {
      fieldId: fieldData.conditionalRule.parentField,
      operator: op === 'not_equals' ? 'notEquals' : op === 'contains' ? 'includes' : op || 'equals',
      value: fieldData.conditionalRule.value ?? '',
    }
  }

  payload.validation = sanitizeValidationConstraints(fieldData.validation)

  if (fieldData.isLocked !== undefined) {
    payload.isLocked = Boolean(fieldData.isLocked)
  }

  const res = await apiRequest('/lead-form/fields', {
    method: 'POST',
    body: payload,
  })

  return {
    success: true,
    schema: normalizeSchema(res.schema),
    revision: res.revision,
    draftVersion: res.draftVersion,
    item: res.item,
  }
}

/**
 * Update field or subfield via PATCH /api/leads/fields/:fieldId
 */
export async function updateFieldApi(revision, fieldId, fieldData) {
  const payload = { revision }

  if (fieldData.label !== undefined && fieldData.label !== null) {
    payload.label = fieldData.label.trim()
  }
  if (fieldData.type !== undefined) {
    payload.type = fieldData.type.toString().toLowerCase()
  }
  if (fieldData.required !== undefined) {
    payload.required = Boolean(fieldData.required)
  }
  if (fieldData.placeholder !== undefined) {
    payload.placeholder = fieldData.placeholder
  }
  if (fieldData.helpText !== undefined) {
    payload.helpText = fieldData.helpText
  }
  if (fieldData.defaultValue !== undefined) {
    payload.defaultValue = fieldData.defaultValue || null
  }
  if (fieldData.layout !== undefined || fieldData.gridWidth !== undefined) {
    const layout = fieldData.layout || fieldData.gridWidth
    payload.layout = layout === 'third' || layout === '1/3' || layout === 'one-third' ? 'third' : (layout === 'half' ? 'half' : 'full')
  }
  if (fieldData.showInForm !== undefined) {
    payload.showInForm = Boolean(fieldData.showInForm)
  }
  if (fieldData.showInTable !== undefined) {
    payload.showInTable = Boolean(fieldData.showInTable)
  }
  if (fieldData.filterable !== undefined || fieldData.isFilterable !== undefined) {
    payload.filterable = Boolean(fieldData.filterable ?? fieldData.isFilterable)
  }
  if (fieldData.searchable !== undefined || fieldData.isSearchable !== undefined) {
    payload.searchable = Boolean(fieldData.searchable ?? fieldData.isSearchable)
  }
  if (fieldData.parentFieldId !== undefined) {
    payload.parentFieldId = fieldData.parentFieldId || null
  }
  if (fieldData.visibilityRule !== undefined) {
    payload.visibilityRule = fieldData.visibilityRule
  } else if (fieldData.conditionalRule) {
    if (fieldData.conditionalRule.enabled && fieldData.conditionalRule.parentField) {
      const op = fieldData.conditionalRule.operator
      payload.visibilityRule = {
        fieldId: fieldData.conditionalRule.parentField,
        operator: op === 'not_equals' ? 'notEquals' : op === 'contains' ? 'includes' : op || 'equals',
        value: fieldData.conditionalRule.value ?? '',
      }
    } else {
      payload.visibilityRule = null
    }
  }
  payload.validation = sanitizeValidationConstraints(fieldData.validation)

  const targetType = (payload.type || fieldData.type || '').toString().toLowerCase()
  if (Array.isArray(fieldData.options)) {
    if (['select', 'radio', 'multiselect'].includes(targetType)) {
      payload.options = fieldData.options.map((opt, i) => {
        const val = typeof opt === 'string' ? opt : opt.value ?? opt.label ?? ''
        const lbl = typeof opt === 'string' ? opt : opt.label ?? opt.value ?? ''
        const oid = typeof opt === 'object' && opt?.id && !opt.id.startsWith('opt_')
          ? opt.id
          : (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `opt_${i}_${Date.now()}`)
        return {
          id: oid,
          label: lbl,
          value: val,
          order: typeof opt === 'object' && typeof opt.order === 'number' ? opt.order : i,
          active: typeof opt === 'object' && opt.active !== undefined ? Boolean(opt.active) : true,
        }
      })
    } else {
      payload.options = []
    }
  }

  const res = await apiRequest(`/leads/fields/${fieldId}`, {
    method: 'PATCH',
    body: payload,
  })

  return {
    success: true,
    schema: normalizeSchema(res.schema),
    revision: res.revision,
    draftVersion: res.draftVersion,
  }
}

/**
 * Archive field or subfield via DELETE /api/leads/fields/:fieldId
 */
export async function archiveFieldApi(revision, fieldId) {
  const res = await apiRequest(`/leads/fields/${fieldId}`, {
    method: 'DELETE',
    body: { revision },
  })
  return {
    success: true,
    schema: normalizeSchema(res.schema),
    revision: res.revision,
    draftVersion: res.draftVersion,
  }
}

/**
 * Reorder categories and fields via POST /api/lead-form/reorder
 */
export async function reorderSchemaApi(revision, categoriesOrder) {
  const res = await apiRequest('/lead-form/reorder', {
    method: 'POST',
    body: {
      revision,
      categories: categoriesOrder,
    },
  })
  return {
    success: true,
    schema: normalizeSchema(res.schema),
    revision: res.revision,
    draftVersion: res.draftVersion,
  }
}

/**
 * Builds lead submission payload respecting the strict backend contract:
 * - System/standard fields go in `data: { [field.label]: stringValue }`
 * - Custom fields go in `customData: { [field.key]: typedValue }`
 * - NO field is sent in both data and customData
 * - Numbers (preserving 0), booleans (preserving false), arrays, and file metadata are preserved
 * - Hidden child fields are purged
 */
export function buildSubmissionPayload(schema, rawValues = {}, { profilePhoto = '', contactMethods = null, importantDates = null, editingLeadId: _editingLeadId = null } = {}) {
  const allFields = schema?.fields || []
  const { values } = purgeHiddenChildValues(rawValues, allFields)

  const data = {}
  const customData = {}

  allFields.forEach((field) => {
    // Skip archived or disabled fields
    if (field.status === 'archived' || !field.showInForm) {
      return
    }

    // Lead ID is auto-generated on backend, skip in data
    if (field.label === 'Lead ID' || field.key === 'lead_id') {
      return
    }

    // Check visibility
    const visible = isFieldVisible(field, values, allFields)
    if (!visible) {
      return
    }

    // Retrieve field value
    const rawVal = values[field.id] !== undefined ? values[field.id] : (values[field.key] !== undefined ? values[field.key] : values[field.label])
    if (rawVal === undefined || rawVal === null || (typeof rawVal === 'string' && rawVal.trim() === '')) {
      return
    }

    const type = (field.rawType || field.type || 'text').toString().toLowerCase()

    if (field.isSystem) {
      // System field -> data[label]
      let stringVal = rawVal
      if (typeof rawVal === 'object') {
        if (Array.isArray(rawVal)) {
          stringVal = rawVal.join(', ')
        } else {
          stringVal = JSON.stringify(rawVal)
        }
      } else {
        stringVal = String(rawVal)
      }
      data[field.label] = stringVal
    } else {
      // Custom field -> customData[key]
      let typedVal = rawVal
      if (type === 'number' || type === 'currency') {
        if (typeof rawVal === 'number') {
          typedVal = rawVal
        } else if (rawVal !== '') {
          const num = Number(rawVal)
          typedVal = Number.isFinite(num) ? num : rawVal
        }
      } else if (type === 'checkbox') {
        typedVal = Boolean(rawVal)
      } else if (type === 'multiselect') {
        typedVal = Array.isArray(rawVal) ? rawVal : [rawVal]
      } else if (type === 'file' || type === 'image') {
        if (rawVal && typeof rawVal === 'object') {
          typedVal = {
            url: rawVal.url || '',
            name: rawVal.name || '',
            mimeType: rawVal.mimeType || (type === 'image' ? 'image/jpeg' : 'application/octet-stream'),
            size: typeof rawVal.size === 'number' ? rawVal.size : 0,
          }
        }
      } else {
        typedVal = typeof rawVal === 'string' ? rawVal.trim() : String(rawVal)
      }

      customData[field.key] = typedVal
    }
  })

  const payload = {
    formVersion: schema?.version || 1,
    data,
    customData,
    profilePhoto: profilePhoto || '',
  }

  if (contactMethods) {
    payload.contactMethods = contactMethods
  }

  if (importantDates) {
    payload.importantDates = importantDates
  }

  return payload
}

/**
 * Detects legacy local storage additions (types, options, hierarchy) not yet present in server draft.
 */
export function detectLegacyLocalAdditions(serverDraft) {
  try {
    const items = []
    const allFields = serverDraft?.fields || []
    const fieldByLabel = new Map(allFields.map((f) => [f.label, f]))

    // 1. Check legacy options in localStorage
    const rawOptions = localStorage.getItem('hcj-select-options')
    if (rawOptions) {
      try {
        const parsed = JSON.parse(rawOptions)
        for (const [label, opts] of Object.entries(parsed)) {
          if (Array.isArray(opts) && opts.length > 0) {
            const f = fieldByLabel.get(label)
            const serverOpts = (f?.options || []).map((o) => (typeof o === 'string' ? o : o.value || o.label))
            const missing = opts.filter((o) => !serverOpts.includes(o))
            if (missing.length > 0) {
              items.push({ type: 'options', label, fieldId: f?.id, missing })
            }
          }
        }
      } catch {}
    }

    // 2. Check legacy parent mappings in localStorage
    const rawParents = localStorage.getItem('hcj-custom-parent-map')
    if (rawParents) {
      try {
        const parsed = JSON.parse(rawParents)
        for (const [childLabel, parentLabel] of Object.entries(parsed)) {
          const childField = fieldByLabel.get(childLabel)
          const parentField = fieldByLabel.get(parentLabel)
          if (childField && parentField && childField.parentFieldId !== parentField.id) {
            items.push({ type: 'parent', label: childLabel, parentLabel, fieldId: childField.id, parentFieldId: parentField.id })
          }
        }
      } catch {}
    }

    // 3. Check legacy custom field types
    const rawTypes = localStorage.getItem('hcj-custom-field-types')
    if (rawTypes) {
      try {
        const parsed = JSON.parse(rawTypes)
        for (const [label, type] of Object.entries(parsed)) {
          const f = fieldByLabel.get(label)
          if (f && f.rawType !== String(type).toLowerCase()) {
            items.push({ type: 'type', label, fieldId: f.id, localType: type })
          }
        }
      } catch {}
    }

    return items
  } catch {
    return []
  }
}

/**
 * Clears legacy local storage schema keys so server API remains sole source of truth.
 */
export function clearLegacyLocalStorage() {
  try {
    localStorage.removeItem('hcj_lead_form_schema')
    localStorage.removeItem('hcj_published_lead_form_schema')
    localStorage.removeItem('hcj_lead_form_backup')
    localStorage.removeItem('hcj-custom-field-types')
    localStorage.removeItem('hcj-custom-parent-map')
    localStorage.removeItem('hcj-select-options')
    localStorage.removeItem('hcj-deleted-fields')
    localStorage.removeItem('hcj-lead-form-config-cache-v1')
  } catch {}
}

