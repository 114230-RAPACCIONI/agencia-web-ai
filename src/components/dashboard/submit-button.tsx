"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/** Botón de envío de un formulario con acción de servidor: se deshabilita y cambia el texto mientras corre. */
export function SubmitButton({
  pendingText,
  children,
  disabled,
  ...props
}: React.ComponentProps<typeof Button> & { pendingText: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" {...props} disabled={pending || disabled}>
      {pending ? pendingText : children}
    </Button>
  );
}
