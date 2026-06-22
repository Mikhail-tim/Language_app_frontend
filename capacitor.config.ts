import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.languageapp.diploma",
  appName: "Language App",
  webDir: "out",
  server: {
    // For live reload during dev, set url to your Next dev server (e.g. http://localhost:3000)
    // url: "http://localhost:3000",
    // cleartext: true,
  },
};

export default config;
