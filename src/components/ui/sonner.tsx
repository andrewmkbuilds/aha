import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "@/lib/theme";

export function Toaster(props: ToasterProps) {
  const { theme } = useTheme();

  return (
    <Sonner
      theme={theme === "light" ? "light" : "dark"}
      position="bottom-right"
      closeButton
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:rounded-xl group-[.toaster]:border group-[.toaster]:border-border group-[.toaster]:bg-card group-[.toaster]:px-4 group-[.toaster]:py-3 group-[.toaster]:text-[13px] group-[.toaster]:font-normal group-[.toaster]:text-card-foreground group-[.toaster]:shadow-xl",
          title: "group-[.toast]:font-medium group-[.toast]:tracking-[-0.01em]",
          description:
            "group-[.toast]:mt-0.5 group-[.toast]:text-[12px] group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:rounded-lg group-[.toast]:bg-primary group-[.toast]:px-2.5 group-[.toast]:text-[12px] group-[.toast]:font-medium group-[.toast]:text-white",
          cancelButton:
            "group-[.toast]:rounded-lg group-[.toast]:bg-secondary group-[.toast]:px-2.5 group-[.toast]:text-[12px] group-[.toast]:text-secondary-foreground",
          closeButton:
            "group-[.toast]:border-border group-[.toast]:bg-card group-[.toast]:text-muted-foreground hover:group-[.toast]:text-foreground",
          success: "group-[.toaster]:[&_[data-icon]]:text-emerald-500",
          error: "group-[.toaster]:[&_[data-icon]]:text-destructive",
          info: "group-[.toaster]:[&_[data-icon]]:text-accent",
        },
      }}
      {...props}
    />
  );
}
