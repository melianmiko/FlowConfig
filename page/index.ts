import { createModal, MODAL_CONFIRM, showToast } from "@zosx/interaction";
import { replace } from "@zosx/router";
import { osImport } from "@zosx/utils";
import { getText as t } from "@zosx/i18n";
import { scrollTo, setScrollLock } from "@zosx/page";
import { ListItem, ListView, SectionHeaderComponent } from "mzfw/device/UiListView";
import { Component } from "mzfw/device/UiComponent";
import { ICON_SIZE } from "mzfw/device/UiProperties";
import { ScreenBoard } from "mzfw/device/ScreenBoard";
import { UNSUPPORTED_REGIONS } from "./lib/constants";
import { FlowConfig } from "./lib/FlowConfig";
import { KNOWN_LANGUAGES } from "./lib/languages";

class RootPage extends ListView<{}> {
  private configInstance = new FlowConfig();

  protected applyLanguage(code: string) {
    const ret = this.configInstance.setConfig(code);

    if(!ret || !this.configInstance.localeCopySuitable()) {
      return this.onApplyComplete(ret);
    }

    createModal({
      content: 'Did you want to also apply UI translations?',
      show: true,
      onClick: ({ type }) => {
        if(type == MODAL_CONFIRM) {
          const ret = this.configInstance.setupLocaleCopy();

          this.onApplyComplete(ret);
        } else {
          this.onApplyComplete(true);
        }
      },
    });
  }

  protected onApplyComplete(ret: boolean) {
    createModal({
      content: ret ? 'Success, reboot device' : 'Something went wrong, check logs',
      show: true,
      onClick(): any {
        replace({ url: 'page/index' });
      },
    });
  }

  protected getAccountRegionStatus(): ListItem | null {
    try {
      const { getProfile } = osImport<any>("@zos/user", "");
      const { region } = getProfile();
      const supported = !UNSUPPORTED_REGIONS.includes(region.toUpperCase());

      return new ListItem({
        title: `Account region: ${region.toUpperCase()}`,
        description: supported ? undefined : 'Flow will not work, create new Zepp account ' +
          'in supported region, for example, in United States.',
        titleColor: supported ? 0xFFFFFF : 0xFF9900,
      })
    } catch {
      return null;
    }
  }

  protected showKeyboard() {
    const kbd = new ScreenBoard({
      forceLayouts: ['en-US']
    });

    kbd.title = "Enter language code to apply";
    kbd.value = '';
    kbd.confirmButtonText = t("Apply");
    kbd.onConfirm = (t: string) => {
      if(t.length != 5 || t[2] != '-') {
        showToast({ content: "Wrong format, example: ru-RU" });
        return;
      }

      const lang = t.substring(0, 2);
      const region = t.substring(3, 5);
      const result = `${lang}-${region.toUpperCase()}`;

      console.log(result);

      this.applyLanguage(result);
    };

    scrollTo({ y: 0 });
    setScrollLock({ lock: true });

    kbd.visible = true;
  }

  protected build(): (Component<any> | null)[] {
    const isDetected = this.configInstance.detectFlow();

    return [
      new SectionHeaderComponent("Compatibility checks"),

      new ListItem({
        title: `FlowConfig ${BUNDLE?.APP_VERSION ?? 'unknown'}`,
        titleColor: 0x55FF55,
      }),

      new ListItem(isDetected ? {
        title: `Zepp Flow ${this.configInstance.version ?? 'unknown'}`,
        description: `Current language: ${this.configInstance.language}`,
        titleColor: 0x33FF33,
      } : {
        title: 'Zepp Flow not found',
        description: 'Make sure that Flow is installed',
        titleColor: 0xFF9900,
      }),

      this.getAccountRegionStatus(),

      ...(isDetected ? [
        new SectionHeaderComponent("Apply language"),
          new ListItem({
            icon: '',
            title: `Custom language`,
            description: `Enter language code in ISO 639-1 format, for example, "ru-RU"`,
            onClick: () => {
              this.showKeyboard();
            }
          }),
      ] : []),
    ];
  }

  protected buildMore(page: number): Promise<Component<any>[]> {
    const pageSize = 10;

    return Promise.resolve(
      KNOWN_LANGUAGES.slice(page * pageSize, (page + 1) * pageSize).map(
        ({ code, name }) => new ListItem({
          title: name,
          description: code,
          icon: `/mzfw/${ICON_SIZE}/${String(this.configInstance.language == code)}.png`,
          onClick: () => {
            this.applyLanguage(code);
          },
        })
      )
    );
  }
}

Page(RootPage.makePage(new RootPage({})));
