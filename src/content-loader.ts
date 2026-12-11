// Content scripts não podem ser módulos ES; este carregador importa o módulo real.
void import(chrome.runtime.getURL("js/content.js"));
