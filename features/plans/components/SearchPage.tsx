import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { es } from "date-fns/locale";
import { subDays } from "date-fns";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Text } from "~/components/ui/text";
import { SEARCH_CATEGORIES } from "../api/types";
import { usePlansUi } from "../stores/plans-ui";

export function SearchPage() {
  const [location, setLocation] = useState("");
  const [date, setDate] = useState<Date | undefined>(undefined);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const navigate = useNavigate();
  const applySearch = usePlansUi((state) => state.applySearch);

  const toggleCategory = (category: string) => {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
    );
  };

  const handleSearch = () => {
    const from = date ? new Date(date) : undefined;
    const to = date ? new Date(date) : undefined;
    if (from) from.setHours(0, 0, 0, 0);
    if (to) to.setHours(23, 59, 59, 999);

    applySearch({
      location: location.trim() || undefined,
      categories: selectedCategories.length > 0 ? selectedCategories : undefined,
      from: from?.toISOString(),
      to: to?.toISOString(),
    });
    navigate({ to: "/" });
  };

  return (
    <div className="flex-1 bg-background">
      <div className="app-column app-top max-w-[42rem] md:max-w-[52rem]">
        <div className="flex items-center gap-4 py-4">
          <Button
            variant="secondary"
            size="icon"
            className="shrink-0 rounded-full"
            onClick={() => navigate({ to: "/" })}
          >
            <ChevronLeft size={24} className="text-primary" />
          </Button>
          <Text className="min-w-0 truncate text-[length:var(--step-1)] font-semibold">
            Busca planes
          </Text>
        </div>

        <div className="mt-4 flex flex-col gap-8">
          <DatePicker
            selected={date}
            onChange={(d: Date | null) => d && setDate(d)}
            minDate={subDays(new Date(), 0)}
            locale={es}
            className="h-12 w-full rounded-lg bg-muted/50 px-4 text-base"
            placeholderText="Selecciona fecha"
            showTimeSelect
            dateFormat="MMMM d, yyyy h:mm aa"
          />
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ubicación del plan"
            className="h-12 text-base"
          />
          <div>
            <Text className="mb-2 block text-base">Categorías</Text>
            <div className="flex flex-wrap gap-2">
              {SEARCH_CATEGORIES.map((category) => (
                <button
                  key={category}
                  onClick={() => toggleCategory(category)}
                  className={`rounded-md px-4 py-2 pointer-coarse:min-h-11 ${
                    selectedCategories.includes(category)
                      ? "bg-primary text-white"
                      : "bg-muted/50 text-muted-foreground"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={handleSearch}
            size="lg"
            className="mb-8 w-full rounded-full pb-[max(1rem,env(safe-area-inset-bottom))] sm:w-auto"
          >
            <Text className="text-white font-semibold">Buscar</Text>
          </Button>
        </div>
      </div>
    </div>
  );
}
