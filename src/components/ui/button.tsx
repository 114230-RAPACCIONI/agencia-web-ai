import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/**
 * `firma` es la próxima acción de la pantalla: una sola por pantalla y por estado.
 * En celular todos los tamaños llegan a 44 px de alto.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-control border font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-out outline-none select-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ink active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-danger [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        firma: "border-action-edge bg-action font-bold text-ink hover:bg-action-hover",
        default: "border-ink bg-ink text-white hover:border-[#2a3a31] hover:bg-[#2a3a31]",
        outline:
          "border-line-strong bg-surface text-ink hover:border-ink-3 hover:bg-sunk aria-expanded:bg-sunk",
        secondary: "border-transparent bg-sunk text-ink hover:bg-[#e8ece6] aria-expanded:bg-[#e8ece6]",
        ghost:
          "border-transparent bg-transparent text-ink-2 hover:bg-ink/5 hover:text-ink aria-expanded:bg-ink/5 aria-expanded:text-ink",
        destructive:
          "border-danger-line bg-surface text-danger hover:border-danger hover:bg-danger-bg focus-visible:outline-danger",
        link: "h-auto! min-h-6 border-transparent bg-transparent px-0! max-md:min-h-11 font-semibold text-toldo underline decoration-1 underline-offset-3 hover:text-ink",
      },
      size: {
        default: "h-9 px-3.5 text-sm max-md:h-11 max-md:px-4",
        sm: "h-[30px] gap-1.5 px-2.5 text-[13px] max-md:h-11 max-md:px-3.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 px-5 text-[15px]",
        icon: "size-9 max-md:size-11",
        "icon-sm": "size-[30px] max-md:size-11 [&_svg:not([class*='size-'])]:size-3.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
