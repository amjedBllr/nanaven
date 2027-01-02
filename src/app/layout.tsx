import type { Metadata, Viewport } from "next";
import { Nunito_Sans, Fraunces, Caveat } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/store/provider";
import { defaultDark, defaultLight } from "@/features/appearance/presets";
import { SplashController } from "./_components/splash-controller";

const nunito = Nunito_Sans({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap" });

export const metadata: Metadata = {
  title: "Nanaven — A little place for everything worth keeping",
  description: "Nanaven is a cozy private scrapbook for picture collections, creative canvases, and expressive profiles.",
  applicationName: "Nanaven",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Nanaven",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4ece0" },
    { media: "(prefers-color-scheme: dark)", color: "#211d1a" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/**
 * Runs before the first paint. It restores the saved Space theme from local
 * storage, or follows the operating system light/dark choice when there is no
 * saved theme yet. That way the beige default theme never flashes first.
 */
const themeInitScript = `(function(){try{
function rgb(hex){try{if(!hex)return "244 236 224";hex=String(hex).replace("#","");if(hex.length===3){hex=hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];}var n=parseInt(hex,16);if(isNaN(n))return "244 236 224";return ((n>>16)&255)+" "+((n>>8)&255)+" "+(n&255);}catch(e){return "244 236 224";}}
var map=[["bg","--bg"],["bgSoft","--bg-soft"],["surface","--surface"],["surface2","--surface-2"],["ink","--ink"],["inkSoft","--ink-soft"],["primary","--primary"],["primaryInk","--primary-ink"],["accent","--accent"],["line","--line"],["nav","--nav"],["hover","--hover"]];
var light=${JSON.stringify(defaultLight)};
var dark=${JSON.stringify(defaultDark)};
var saved=null;try{var raw=localStorage.getItem("nanaven:v1:space-theme");if(raw)saved=JSON.parse(raw);}catch(e){saved=null;}
if(saved&&saved.light)light=Object.assign({},light,saved.light);
if(saved&&saved.dark)dark=Object.assign({},dark,saved.dark);
var mode=(saved&&saved.mode)?saved.mode:"system";
var pref=false;try{pref=!!(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);}catch(e){}
var eff=mode==="system"?(pref?"dark":"light"):mode;
var pal=eff==="dark"?dark:light;
var r=document.documentElement;
for(var i=0;i<map.length;i++){r.style.setProperty(map[i][1],rgb(pal[map[i][0]]));}
r.style.setProperty("--danger",rgb(eff==="dark"?"#e08a7a":"#b5523f"));
r.style.setProperty("--shadow",eff==="dark"?"0 0 0":"90 60 30");
r.dataset.theme=eff;r.style.colorScheme=eff;
window.setTimeout(function(){var s=document.getElementById("nv-splash");if(s){s.classList.add("nv-splash-hide");}},9000);
}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${nunito.variable} ${fraunces.variable} ${caveat.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <StoreProvider>
          {children}
          <SplashController />
        </StoreProvider>
      </body>
    </html>
  );
}
