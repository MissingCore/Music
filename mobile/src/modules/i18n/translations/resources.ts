// Copyright (C) 2024 - present, MissingCore
// SPDX-License-Identifier: AGPL-3.0-only

import ar from "./ar.json";
import ca from "./ca.json";
import da from "./da.json";
import de from "./de.json";
import el from "./el.json";
import en from "./en.json";
import es from "./es.json";
import fa from "./fa.json";
import fr from "./fr.json";
import hi from "./hi.json";
import id from "./id.json";
import it from "./it.json";
import ja from "./ja.json";
import ko from "./ko.json";
import pl from "./pl.json";
import ptBR from "./pt-BR.json";
import ru from "./ru.json";
import tr from "./tr.json";
import zhHans from "./zh-Hans.json";
import zhHant from "./zh-Hant.json";

export const resources = {
  ar: { translation: ar },
  ca: { translation: ca },
  da: { translation: da },
  de: { translation: de },
  el: { translation: el },
  en: { translation: en },
  es: { translation: es },
  fa: { translation: fa },
  fr: { translation: fr },
  hi: { translation: hi },
  id: { translation: id },
  it: { translation: it },
  ja: { translation: ja },
  ko: { translation: ko },
  pl: { translation: pl },
  "pt-BR": { translation: ptBR },
  ru: { translation: ru },
  tr: { translation: tr },
  "zh-Hans": { translation: zhHans },
  "zh-Hant": { translation: zhHant },
} satisfies Record<string, Record<"translation", any>>;
