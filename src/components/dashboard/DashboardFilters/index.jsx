import { CalendarDays, Layers3, BriefcaseBusiness } from "lucide-react";
import { UserFilter } from "../../UserFilter/UserFilter";
import { FilterPicker } from "../../UserFilter/FilterPicker";

const ranges = [
  "This Month",
  "Today",
  "Last 7 Days",
  "Last 30 Days",
  "All Time",
];

export function DashboardFilters({
  user,
  range,
  users = [{ value: "", label: "All Users" }],
  showUserFilter = true,
  onUserChange,
  onRangeChange,
  step = "", variant = "", businessType = "", filterOptions = {}, onStepChange, onVariantChange, onBusinessTypeChange,
}) {
  return (
    <div className="relative flex flex-wrap items-center gap-2.5 min-[769px]:gap-3.5 ml-auto max-[1050px]:ml-0 max-[480px]:w-full max-[480px]:flex-col">
      {showUserFilter && (
        <UserFilter value={user} options={users} onChange={onUserChange} />
      )}
      <FilterPicker label="Business type" icon={BriefcaseBusiness} value={businessType} onChange={onBusinessTypeChange} options={[{ value: "", label: "All Business Types" }, ...(filterOptions.businessTypes || []).map(value => ({ value, label: value }))]} />
      <FilterPicker label="Step" icon={Layers3} value={step} onChange={onStepChange} options={[{ value: "", label: "All Steps" }, ...(filterOptions.steps || []).map(value => ({ value: String(value), label: `Step ${value}` }))]} />
      <FilterPicker label="Variant" icon={Layers3} value={variant} onChange={onVariantChange} options={[{ value: "", label: "All Variants" }, ...(filterOptions.variants || []).map(value => ({ value, label: `Variant ${value}` }))]} />
      <FilterPicker label="Period" icon={CalendarDays} value={range} options={ranges} onChange={onRangeChange} />
    </div>
  );
}
