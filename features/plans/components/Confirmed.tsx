import { Text } from "~/components/ui/text";

interface ConfirmedProps {
  planTitle: string;
  planImage: string;
  userImage: string;
  hoursToRespond?: number;
  onClose?: () => void;
  creatorPhone: string | null | undefined;
}

export function Confirmed({
  planImage,
  userImage,
  hoursToRespond = 36,
  onClose,
  creatorPhone,
}: ConfirmedProps) {
  const whatsappUrl = creatorPhone
    ? `https://wa.me/+51${creatorPhone}?text=Hola que tal`
    : "#";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-fade-in flex max-h-[85dvh] w-full max-w-sm flex-col items-center overflow-y-auto rounded-3xl bg-background p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-center mb-6">
          <div className="relative -right-4">
            <img
              src={planImage}
              alt=""
              className="size-24 rounded-full object-cover"
            />
          </div>
          <div className="relative -left-4">
            <img
              src={userImage}
              alt=""
              className="size-24 rounded-full object-cover"
            />
          </div>
        </div>

        <div className="items-center mb-10 text-center">
          <img
            src="https://img.icons8.com/?size=300&id=IBUUC7KokVgW&format=png&color=000000"
            alt=""
            className="mx-auto mb-2 size-24"
          />
          <Text className="text-2xl font-bold mb-2">¡Te has unido!</Text>

          <Text className="text-muted-foreground text-center">
            Tienes {hoursToRespond} horas para coordinar los detalles del plan
          </Text>
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-8 font-semibold text-white pointer-coarse:min-h-12 hover:opacity-90"
        >
          <img
            src="https://img.icons8.com/?size=100&id=85088&format=png&color=FFFFFF"
            alt=""
            className="size-5 shrink-0"
          />
          <Text className="text-white">Hablar por Whatsapp</Text>
        </a>
      </div>
    </div>
  );
}
