import { useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSession, useSignInEmail, useSignUpEmail } from "@better-auth-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Text } from "~/components/ui/text";
import { client } from "~/lib/neon";

const signInSchema = z.object({
  email: z.string().email("Correo inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
});

const signUpSchema = signInSchema.extend({
  nombre: z.string().trim().min(2, "Ingresa tu nombre"),
  apellido: z.string().trim().min(2, "Ingresa tu apellido"),
});

function safeRedirect(target: string | undefined) {
  if (!target || !target.startsWith("/") || target.startsWith("//")) return "/";
  return target;
}

export function AuthPage({
  path,
  redirectTo,
}: {
  path: string;
  redirectTo?: string;
}) {
  const { data: session } = useSession(client.auth);
  const navigate = useNavigate();
  const isSignUp = path === "sign-up";

  useEffect(() => {
    if (session?.user) {
      void navigate({ href: safeRedirect(redirectTo), replace: true });
    }
  }, [session, navigate, redirectTo]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold">{isSignUp ? "Crear cuenta" : "Bienvenido"}</h1>
          <p className="text-muted-foreground">
            {isSignUp
              ? "Regístrate en Weekendly"
              : "Inicia sesión en tu cuenta de Weekendly"}
          </p>
        </div>

        {isSignUp ? (
          <SignUpForm redirectTo={redirectTo} />
        ) : (
          <SignInForm redirectTo={redirectTo} />
        )}

        <p className="text-center text-sm text-muted-foreground">
          {isSignUp ? (
            <Link
              to="/auth/$path"
              params={{ path: "sign-in" }}
              search={{ redirectTo }}
              className="text-primary font-semibold underline"
            >
              Ya tengo cuenta
            </Link>
          ) : (
            <Link
              to="/auth/$path"
              params={{ path: "sign-up" }}
              search={{ redirectTo }}
              className="text-primary font-semibold underline"
            >
              Crea una cuenta
            </Link>
          )}
        </p>
      </div>
    </div>
  );
}

function SignInForm({ redirectTo }: { redirectTo?: string }) {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof signInSchema>>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const signIn = useSignInEmail(client.auth, {
    onSuccess: () => {
      toast.success("Sesión iniciada");
      void navigate({ href: safeRedirect(redirectTo), replace: true });
    },
    onError: (error) => toast.error(error.message || "No se pudo iniciar sesión"),
  });

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit(({ email, password }) => signIn.mutate({ email, password }))}
    >
      <div className="space-y-1">
        <Input type="email" placeholder="Correo" autoComplete="email" {...register("email")} />
        {errors.email && <Text className="text-sm text-destructive">{errors.email.message}</Text>}
      </div>
      <div className="space-y-1">
        <Input
          type="password"
          placeholder="Contraseña"
          autoComplete="current-password"
          {...register("password")}
        />
        {errors.password && (
          <Text className="text-sm text-destructive">{errors.password.message}</Text>
        )}
      </div>
      <Button type="submit" className="w-full" size="lg" disabled={signIn.isPending}>
        {signIn.isPending ? (
          <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
        ) : (
          <Text>Iniciar sesión</Text>
        )}
      </Button>
    </form>
  );
}

function SignUpForm({ redirectTo }: { redirectTo?: string }) {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { nombre: "", apellido: "", email: "", password: "" },
  });

  const signUp = useSignUpEmail(client.auth, {
    onSuccess: () => {
      toast.success("Cuenta creada");
      void navigate({ href: safeRedirect(redirectTo), replace: true });
    },
    onError: (error) => toast.error(error.message || "No se pudo crear la cuenta"),
  });

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit(({ nombre, apellido, email, password }) =>
        signUp.mutate({ name: `${nombre} ${apellido}`.trim(), email, password })
      )}
    >
      <div className="space-y-1">
        <Input placeholder="Nombre" autoComplete="given-name" {...register("nombre")} />
        {errors.nombre && (
          <Text className="text-sm text-destructive">{errors.nombre.message}</Text>
        )}
      </div>
      <div className="space-y-1">
        <Input placeholder="Apellido" autoComplete="family-name" {...register("apellido")} />
        {errors.apellido && (
          <Text className="text-sm text-destructive">{errors.apellido.message}</Text>
        )}
      </div>
      <div className="space-y-1">
        <Input type="email" placeholder="Correo" autoComplete="email" {...register("email")} />
        {errors.email && <Text className="text-sm text-destructive">{errors.email.message}</Text>}
      </div>
      <div className="space-y-1">
        <Input
          type="password"
          placeholder="Contraseña"
          autoComplete="new-password"
          {...register("password")}
        />
        {errors.password && (
          <Text className="text-sm text-destructive">{errors.password.message}</Text>
        )}
      </div>
      <Button type="submit" className="w-full" size="lg" disabled={signUp.isPending}>
        {signUp.isPending ? (
          <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
        ) : (
          <Text>Registrarse</Text>
        )}
      </Button>
    </form>
  );
}
