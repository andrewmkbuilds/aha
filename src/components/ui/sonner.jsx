import { Toaster as Sonner } from "sonner";
import { useTheme } from "@/lib/theme";

const Toaster = ({ ...props }) => {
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
            "group toast group-[.toaster]:rounded-xl group-[.toaster]:border group-[.toaster]:border-border group-[.toaster]:bg-card group-[.toaster]:px-4 group-[.toaster]:py-3 group-[.toaster]:text-[13px] group-[.toaster]:font-normal group-[.toaster]:text-card-foreground group-[.toaster]:shadow-[0_20px_60px_-24px_rgba(0,0,0,0.85)]",
          title: "group-[.toast]:font-medium group-[.toast]:tracking-[-0.01em]",
          description: "group-[.toast]:mt-0.5 group-[.toast]:text-[12px] group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:rounded-lg group-[.toast]:bg-[#8B5CF6] group-[.toast]:px-2.5 group-[.toast]:text-[12px] group-[.toast]:font-medium group-[.toast]:text-white",
          cancelButton:
            "group-[.toast]:rounded-lg group-[.toast]:bg-secondary group-[.toast]:px-2.5 group-[.toast]:text-[12px] group-[.toast]:text-secondary-foreground",
          closeButton:
            "group-[.toast]:border-border group-[.toast]:bg-card group-[.toast]:text-muted-foreground hover:group-[.toast]:text-foreground",
          success: "group-[.toaster]:[&_[data-icon]]:text-[#34D399]",
          error: "group-[.toaster]:[&_[data-icon]]:text-[#F87171]",
          info: "group-[.toaster]:[&_[data-icon]]:text-[#22D3EE]",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };