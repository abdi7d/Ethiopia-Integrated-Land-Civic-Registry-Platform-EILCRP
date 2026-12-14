import React from "react";
import { Home, MapPin, Globe } from "lucide-react";
import { useTrilingual } from "@/store/useLanguageStore";

export type ResidencyScenario = "on_site_resident" | "intra_city_resident" | "external_commuter";

interface ResidencyScenarioSelectorProps {
  scenario: ResidencyScenario;
  onSelectScenario: (scenario: ResidencyScenario) => void;
}

export const ResidencyScenarioSelector: React.FC<ResidencyScenarioSelectorProps> = ({
  scenario,
  onSelectScenario,
}) => {
  const { t } = useTrilingual();
  const options = [
    {
      id: "on_site_resident" as ResidencyScenario,
      title: t(" On-Site Household Residency", " በቦታው ቤተሰብ", " Maatii Bakka Jiru"),
      icon: Home,
    },
    {
      id: "intra_city_resident" as ResidencyScenario,
      title: t(" Intra-City Residency", " ከተማ ውስጥ ነዋሪ", " Jiraataa Magaalaa"),
      icon: MapPin,
    },
    {
      id: "external_commuter" as ResidencyScenario,
      title: t(" External Commuter Residency", " ከውጭ ሚሄዱ ነዋሪ", " Jiraataa Ala"),
      icon: Globe,
    },
  ];

  return (
    <div className="select-none space-y-1.5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        {options.map((opt) => {
          const isSelected = scenario === opt.id;
          const Icon = opt.icon;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectScenario(opt.id)}
              className={`py-2 px-3 border transition-all cursor-pointer rounded-none flex items-center justify-center gap-2 text-[11px] font-black uppercase tracking-wider text-center ${
                isSelected
                  ? "border-app-accent text-app-accent bg-app-accent/5 border-l-[3.5px]"
                  : "border-app-muted/30 text-app-muted bg-transparent hover:border-app-muted hover:text-app-dark"
              }`}
            >
              <Icon size={13} className={isSelected ? "text-app-accent" : "text-app-muted"} />
              <span>{opt.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
