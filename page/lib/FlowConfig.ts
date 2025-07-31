import { renameSync } from "@zosx/fs";
import { Path } from "mzfw/device/Path";
import { FlowJsonConfig } from "../model";
import { FLOW_APP_IDS } from "./constants";

export class FlowConfig {
  appRootLocation: string;
  configFileLocation: string;
  version: string;
  language: string;

  getLocalePath(locale: string = 'en-US'): Path {
    return new Path("full", `${this.appRootLocation}/assets/raw/locale/${locale}.btxt`);
  }

  detectFlow(): boolean {
    for(const appIdStr of FLOW_APP_IDS) {
      const configFileCandidate = new Path("full", `/storage/js_apps/data/${appIdStr}/flex_set.txt`);

      if(configFileCandidate.exists()) {
        try {
          const configJson: FlowJsonConfig = configFileCandidate.fetchJSON();

          this.configFileLocation = configFileCandidate.absolutePath;
          this.appRootLocation = `/storage/js_apps/${appIdStr}`;
          this.version = configJson.lastVersion;
          this.language = configJson.flowLanguageCodeZone;

          return true;
        } catch (e) {
          console.log(e);
        }
      }
    }

    return false;
  }

  localeCopySuitable() {
    return this.language != 'en-US' && this.getLocalePath(this.language).exists();
  }

  setupLocaleCopy(): boolean {
    const sourcePath = this.getLocalePath(this.language);
    const targetPath = this.getLocalePath('en-US');
    const backupPath = this.getLocalePath('en-US.orig');
    const tempFile = new Path('data', 'temp.btxt');

    try {
      console.log("Removing old temp file...");
      if(tempFile.exists()) {
        tempFile.remove();
      }

      if(!backupPath.exists()) {
        console.log("Backing up original English translation...");
        renameSync({
          oldPath: targetPath.relativePath,
          newPath: backupPath.relativePath,
        });
      } else if(targetPath.exists()) {
        console.log("Removing old installed translation...");
        targetPath.remove();
      }

      console.log("Creating temp file...");
      tempFile.override(sourcePath.fetch());

      console.log("Moving temp file...");
      renameSync({
        oldPath: tempFile.relativePath,
        newPath: targetPath.relativePath,
      });

      return true;
    } catch(e) {
      console.log(e);
      return false;
    }
  }

  setConfig(language: string): boolean {
    try {
      console.log("Reading original config...");
      const origFile = new Path('full', this.configFileLocation);
      const origConfig: FlowJsonConfig = origFile.fetchJSON();
      const updatedConfig: FlowJsonConfig = {
        ...origConfig,
        flowLanguageCodeZone: language,
      };

      console.log("Creating temp config file...");
      const tempFile = new Path('data', 'temp.json');
      tempFile.remove();
      tempFile.overrideWithJSON(updatedConfig);

      console.log("Removing orig config file...");
      origFile.remove();

      console.log(`Trying to rename file ${tempFile.relativePath} over ${origFile.relativePath}`);
      renameSync({
        oldPath: tempFile.relativePath,
        newPath: origFile.relativePath,
      });

      this.language = language;

      return true;
    } catch(e) {
      console.log(e);

      return false;
    }
  }
}
