import os from "os";
import fs from "fs";

const configPath = `${os.homedir()}/.gatorconfig.json`;

export function readConfig() {
  const fileContent = fs.readFileSync(configPath, "utf-8");
  return JSON.parse(fileContent) as {
    db_url: string;
    currentUserName?: string;
  };
}

export function setUser(username: string) {
  const config = readConfig();
  config.currentUserName = username;
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}
