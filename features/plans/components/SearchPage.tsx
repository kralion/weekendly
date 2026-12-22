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
    <div className="min-h-screen bg-background pt-12">
      <div className="px-6 py-4 flex items-center md:mx-auto md:w-1/2">
        <Button
          variant="secondary"
          size="icon"
          className="rounded-full"
          onClick={() => navigate({ to: "/" })}
        >
          <ChevronLeft size={24} className="text-primary" />
        </Button>
        <Text className="text-xl font-semibold ml-4 md:text-2xl">Busca planes</Text>
      </div>

      <div className="flex flex-col gap-8 p-6 mt-4 md:max-w-2xl md:mx-auto">
        <DatePicker
          selected={date}
          onChange={(d: Date | null) => d && setDate(d)}
          minDate={subDays(new Date(), 0)}
          locale={es}
          className="flex-1 h-12 px-4 rounded-lg bg-muted/50 text-base w-full"
          placeholderText="Selecciona fecha"
          showTimeSelect
          dateFormat="MMMM d, yyyy h:mm aa"
        />
        <Input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Ubicación del plan"
          className="md:text-base md:h-12"
        />
        <div>
          <Text className="text-base mb-2 md:text-lg">Categorías</Text>
          <div className="flex flex-wrap gap-2">
            {SEARCH_CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => toggleCategory(category)}
                className={`rounded-md px-6 py-2 md:px-8 md:py-3 ${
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
      </div>
      <Button onClick={handleSearch} size="lg" className="m-4 md:mx-auto md:p-5">
        <Text className="text-white font-semibold text-lg">Buscar</Text>
      </Button>
    </div>
  );
}
