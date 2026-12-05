import { Building2, Globe2, MapPin, Phone, Target, UserRound, UserRoundCheck, FilePenLine, PhoneCall, CircleDollarSign } from 'lucide-react'

export const groups = [
  { id: 'person', title: 'Person Information', icon: UserRound, tone: 'blue', fields: ['Lead ID', 'First Name', 'Middle Name', 'Last Name', 'Full Name', 'Gender', 'Status', 'Special Date'], locked: ['Full Name'] },
  { id: 'contact', title: 'Contact Information', icon: Phone, tone: 'teal', fields: ['Email', 'Contact'] },
  { id: 'company', title: 'Company Information', icon: Building2, tone: 'violet', fields: ['Company Name', 'Business Category', 'Company Type', 'Company Register No', 'TAN No'] },
  { id: 'address', title: 'Address Information', icon: MapPin, tone: 'rose', fields: ['Address', 'Address Type', 'Country', 'State', 'City', 'Area', 'Zip Code / Postal Code', 'Street'] },
  { id: 'social', title: 'Social Media', icon: Globe2, tone: 'sky', fields: ['LinkedIn URL', 'Facebook URL', 'Instagram URL', 'Twitter / X URL', 'Website'] },
  { id: 'source', title: 'Lead Source', icon: Target, tone: 'red', fields: ['Source', 'WhatsApp'] },
]



export const extraGroups = [
  { id: 'assignment', title: 'Assignment Information', icon: UserRoundCheck, tone: 'blue', fields: ['Assigned To', 'Assigned By'] },
  { id: 'additional', title: 'Additional Information', icon: FilePenLine, tone: 'teal', fields: ['Notes', 'Remarks'] },
  { id: 'calling', title: 'Calling Status', icon: PhoneCall, tone: 'orange', fields: ['Calling Status'] },
  { id: 'auto', title: 'Auto Lead', icon: FilePenLine, tone: 'rose', fields: ['-----'] },
  { id: 'sales', title: 'Sales Information + Pending', icon: CircleDollarSign, tone: 'gold', fields: [] },
]

