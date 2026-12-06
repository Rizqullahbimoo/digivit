import { cormorant } from "@/templates/undangan/_shared/fonts";

export default function ContohLayout({ children }: LayoutProps<"/contoh">) {
  return <div className={`${cormorant.variable} contents`}>{children}</div>;
}
