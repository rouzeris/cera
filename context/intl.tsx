import createContextHook from "@nkzw/create-context-hook";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useMemo, useState } from "react";

export type AppLocale = "en" | "pl" | "ua";

type TranslationParams = Record<string, string | number>;

const STORAGE_KEY = "app_locale";
const SUPPORTED_LOCALES: AppLocale[] = ["en", "pl", "ua"];

const enTranslations = {
  "journal.tab": "Journal",
  "journal.title": "Skin journal",
  "journal.search": "Search products and observations",
  "journal.all": "All",
  "journal.products": "Products",
  "journal.edit": "Edit",
  "journal.menu": "Entry options",
  "journal.date": "Date",
  "journal.invalid": "Enter a valid date (YYYY-MM-DD)",
  "journal.irritation": "Irritation",
  "journal.stinging": "Stinging",
  "journal.tightness": "Tightness",
  "journal.itch": "Itching",
  "journal.flaking": "Flaky scalp",
  "journal.oilyRoots": "Oily roots",
  "journal.dryHair": "Dry hair",
  "journal.info": "Privacy",
  "journal.noResults": "No matching entries.",
  "journal.intro": "Record what changed in your skin and when.",
  "journal.privacy":
    "Cera saves these entries in local app storage and does not send them to a server.",
  "journal.prompt": "What did you notice?",
  "journal.trackPeriod": "During my period",
  "journal.trackProduct": "After a new product",
  "journal.promptPeriod": "How did your skin feel during your period today?",
  "journal.promptProduct": "What did you notice after using the new product?",
  "journal.productRequired": "Name of the new product",
  "journal.earlier": "Earlier entries",
  "journal.earlierHint":
    "These entries were saved before the journal was split.",
  "journal.dryness": "Dryness",
  "journal.unchanged": "No change",
  "journal.redness": "Redness",
  "journal.breakouts": "Breakouts",
  "journal.period": "Period",
  "journal.product": "New product used today (optional)",
  "journal.note": "Note (optional)",
  "journal.history": "History",
  "area.label": "Category",
  "area.face": "Face",
  "area.body": "Body",
  "area.scalp": "Hair and scalp",
  "area.unassigned": "Uncategorized",
  "journal.chooseShelfProduct": "Choose a shelf product (optional)",
  "journal.newEntry": "New entry",
  "settings.productTimelines": "Product timelines",
  "settings.productTimelinesBody":
    "Hide the timeline without deleting entries.",
  "journal.timelinePeriod": "Skin changes during your period",
  "journal.timelineProduct": "Skin changes after a new product",
  "journal.allProducts": "All products",
  "journal.allCategories": "All categories",
  "journal.historyProduct": "Product",
  "journal.timelineHint": "Only days with an entry are shown.",
  "journal.empty": "No entries yet.",
  "journal.failed": "Could not save your entry. Please try again.",
  "journal.saved": "Entry saved",
  "journal.delete": "Delete entry for {date}?",
  "journal.loadFailed": "Could not load your journal.",
  "journal.deleteFailed": "Could not delete the entry. Please try again.",
  "a11y.close": "Close",
  "a11y.previousMonth": "Previous month",
  "a11y.nextMonth": "Next month",
  "a11y.openCalendar": "Open usage calendar",
  "a11y.previousDay": "Previous day",
  "a11y.nextDay": "Next day",
  "add.addPhoto": "Add Photo",
  "add.brand": "Brand",
  "add.brandPlaceholder": "e.g. The Ordinary",
  "add.daily": "Daily",
  "add.endDate": "End Date",
  "add.frequency": "Frequency",
  "add.indefinite": "Indefinite",
  "add.interval": "Interval",
  "add.noEndDate": "No end date",
  "add.catalogSuggestions": "Product suggestions",
  "add.catalogMatchesAvailable": "Product suggestions available",
  "add.noCatalogMatches": "No catalog matches",
  "add.searchingCatalog": "Searching catalog…",
  "add.paoMonths": "PAO (Months)",
  "add.productName": "Product Name",
  "add.productNamePlaceholder": "e.g. Niacinamide 10% + Zinc 1%",
  "add.repeatEvery": "Repeat every",
  "add.routineTime": "Routine Time",
  "add.selectDate": "Select date",
  "add.specificDays": "Specific Days",
  "add.startDate": "Start Date",
  "add.title": "Add Product",
  "edit.title": "Edit Product",
  "edit.action": "Edit {name}",
  "edit.notFound": "This product is no longer on your shelf.",
  "calendar.noRoutineData": "No routine data for {date}",
  "calendar.noProductsUsed": "No products used on this day",
  "calendar.title": "Usage Calendar",
  "common.cancel": "Cancel",
  "common.days": "days",
  "common.delete": "Delete",
  "common.done": "Done",
  "common.oops": "Oops!",
  "common.save": "Save",
  "common.today": "Today",
  "common.version": "Version {version}",
  "error.message": "Something went wrong",
  "error.subtitle": "An unexpected error occurred",
  "error.tryAgain": "Try Again",
  "error.restart": "If this keeps happening, try restarting the app",
  "ingredients.compatibleBody": "Your products are compatible with each other",
  "ingredients.compatibleTitle": "No Conflicts Found",
  "ingredients.compactConflict":
    "Possible conflict: “{productA}” and “{productB}”.",
  "ingredients.conflictsDetected": "{count} ingredient conflicts detected",
  "ingredients.highSeverity": "{count} high severity",
  "ingredients.reviewCombinations": "Review your product combinations",
  "ingredients.showLess": "Show Less",
  "ingredients.showMore": "Show {count} More",
  "language.en": "English",
  "language.pl": "Polski",
  "language.ua": "Українська",
  "language.section": "Language",
  "notFound.body": "This screen doesn't exist.",
  "notFound.home": "Go to home screen!",
  "routine.emptyBody":
    "Add products to your shelf and assign them to your routine to get started.",
  "routine.emptyTitle": "Your routine is empty.",
  "routine.evening": "Evening",
  "routine.goToShelf": "Go to Shelf",
  "routine.morning": "Morning",
  "routine.title": "My Routine",
  "settings.appearance": "Appearance",
  "settings.auto": "Auto",
  "settings.contactSupport": "Contact Support",
  "settings.deleteAllData": "Delete All Data",
  "settings.deleteAllDataBody":
    "This will permanently delete all your products, routines, journal entries, and history. This action cannot be undone.",
  "settings.deleteFailed": "Deletion Failed",
  "settings.deleteFailedBody":
    "Some local data could not be deleted. Please try again.",
  "settings.detailedExplanations": "Detailed Conflict Alerts",
  "settings.detailedExplanationsBody":
    "Turn off to see only a short warning with the product names.",
  "settings.developer": "Developer",
  "settings.exportData": "Export Data",
  "settings.exportFailed": "Export Failed",
  "settings.exportFailedBody": "Could not export your data. Please try again.",
  "settings.ingredientAnalysis": "Ingredient Analysis",
  "settings.legal": "Legal",
  "settings.dark": "Dark",
  "settings.light": "Light",
  "settings.privacyPolicy": "Privacy Policy",
  "settings.productsCount": "{count} products",
  "settings.rateApp": "Rate the App",
  "settings.rateBody":
    "Thank you for your interest! Rating is available on mobile apps.",
  "settings.rateTitle": "Rate Us",
  "settings.support": "Support",
  "settings.supportSubject": "Skincare Calendar Support",
  "settings.terms": "Terms of Service",
  "shelf.addFirst": "Add First Product",
  "shelf.daysLeft": "{count} days left",
  "shelf.emptyBody":
    "Add your skincare products to track expiration dates and build your routine.",
  "shelf.emptyTitle": "Your shelf is empty",
  "shelf.expired": "Expired {count} days ago",
  "shelf.notOpened": "Not opened yet",
  "shelf.deleteTitle": "Delete product?",
  "shelf.deleteBody": "Delete {name} from your shelf and routines?",
  "shelf.title": "My Shelf",
  "tabs.routine": "Routine",
  "tabs.settings": "Settings",
  "tabs.shelf": "Shelf",
  "time.evening": "Evening",
  "time.morning": "Morning",
  unknownProduct: "Unknown Product",
} as const;

export type TranslationKey = keyof typeof enTranslations;

const translations = {
  en: enTranslations,
  pl: {
    "journal.tab": "Dziennik",
    "journal.title": "Dziennik skóry",
    "journal.search": "Szukaj kosmetyków i obserwacji",
    "journal.all": "Wszystkie",
    "journal.products": "Kosmetyki",
    "journal.edit": "Edytuj",
    "journal.menu": "Opcje wpisu",
    "journal.date": "Data",
    "journal.invalid": "Wpisz poprawną datę (RRRR-MM-DD)",
    "journal.irritation": "Podrażnienie",
    "journal.stinging": "Szczypanie",
    "journal.tightness": "Ściągnięcie",
    "journal.itch": "Swędzenie",
    "journal.flaking": "Łuszczenie skóry głowy",
    "journal.oilyRoots": "Przetłuszczanie u nasady",
    "journal.dryHair": "Suche włosy",
    "journal.info": "Prywatność",
    "journal.noResults": "Brak pasujących wpisów.",
    "journal.intro": "Zapisz, co zauważyłaś na skórze i kiedy.",
    "journal.privacy":
      "Cera zapisuje wpisy lokalnie i nie wysyła ich na serwer.",
    "journal.prompt": "Co zauważyłaś?",
    "journal.trackPeriod": "Podczas okresu",
    "journal.trackProduct": "Po nowym kosmetyku",
    "journal.promptPeriod": "Jak czuła się dziś Twoja skóra podczas okresu?",
    "journal.promptProduct": "Co zauważyłaś po użyciu nowego kosmetyku?",
    "journal.productRequired": "Nazwa nowego kosmetyku",
    "journal.earlier": "Wcześniejsze wpisy",
    "journal.earlierHint": "Te wpisy zapisano przed rozdzieleniem dziennika.",
    "journal.dryness": "Suchość",
    "journal.unchanged": "Bez zmian",
    "journal.redness": "Zaczerwienienie",
    "journal.breakouts": "Wypryski",
    "journal.period": "Okres",
    "journal.product": "Nowy kosmetyk użyty dziś (opcjonalnie)",
    "journal.note": "Notatka (opcjonalnie)",
    "journal.history": "Historia",
    "area.label": "Kategoria",
    "area.face": "Twarz",
    "area.body": "Ciało",
    "area.scalp": "Włosy i skóra głowy",
    "area.unassigned": "Bez kategorii",
    "journal.chooseShelfProduct": "Wybierz kosmetyk z półki (opcjonalnie)",
    "journal.newEntry": "Nowy wpis",
    "settings.productTimelines": "Wykresy po kosmetykach",
    "settings.productTimelinesBody": "Ukrywa osie czasu bez usuwania wpisów.",
    "journal.timelinePeriod": "Zmiany cery podczas okresu",
    "journal.timelineProduct": "Zmiany cery po nowym kosmetyku",
    "journal.allProducts": "Wszystkie kosmetyki",
    "journal.allCategories": "Wszystkie kategorie",
    "journal.historyProduct": "Kosmetyk",
    "journal.timelineHint": "Widać tylko dni z zapisanym wpisem.",
    "journal.empty": "Nie masz jeszcze wpisów.",
    "journal.failed": "Nie udało się zapisać wpisu. Spróbuj ponownie.",
    "journal.saved": "Wpis zapisany",
    "journal.delete": "Usunąć wpis z dnia {date}?",
    "journal.loadFailed": "Nie udało się wczytać dziennika.",
    "journal.deleteFailed": "Nie udało się usunąć wpisu. Spróbuj ponownie.",
    "a11y.close": "Zamknij",
    "a11y.previousMonth": "Poprzedni miesiąc",
    "a11y.nextMonth": "Następny miesiąc",
    "a11y.openCalendar": "Otwórz kalendarz użycia",
    "a11y.previousDay": "Poprzedni dzień",
    "a11y.nextDay": "Następny dzień",
    "add.addPhoto": "Dodaj zdjęcie",
    "add.brand": "Marka",
    "add.brandPlaceholder": "np. The Ordinary",
    "add.daily": "Codziennie",
    "add.endDate": "Data zakończenia",
    "add.frequency": "Częstotliwość",
    "add.indefinite": "Bezterminowo",
    "add.interval": "Interwał",
    "add.noEndDate": "Bez daty końcowej",
    "add.catalogSuggestions": "Podpowiedzi produktów",
    "add.catalogMatchesAvailable": "Podpowiedzi produktów są dostępne",
    "add.noCatalogMatches": "Brak wyników w katalogu",
    "add.searchingCatalog": "Przeszukiwanie katalogu…",
    "add.paoMonths": "PAO (miesiące)",
    "add.productName": "Nazwa produktu",
    "add.productNamePlaceholder": "np. Niacinamide 10% + Zinc 1%",
    "add.repeatEvery": "Powtarzaj co",
    "add.routineTime": "Pora rutyny",
    "add.selectDate": "Wybierz datę",
    "add.specificDays": "Wybrane dni",
    "add.startDate": "Data rozpoczęcia",
    "add.title": "Dodaj produkt",
    "edit.title": "Edytuj produkt",
    "edit.action": "Edytuj: {name}",
    "edit.notFound": "Tego kosmetyku nie ma już na półce.",
    "calendar.noRoutineData": "Brak danych rutyny dla {date}",
    "calendar.noProductsUsed": "Brak użytych produktów tego dnia",
    "calendar.title": "Kalendarz użycia",
    "common.cancel": "Anuluj",
    "common.days": "dni",
    "common.delete": "Usuń",
    "common.done": "Gotowe",
    "common.oops": "Ups!",
    "common.save": "Zapisz",
    "common.today": "Dzisiaj",
    "common.version": "Wersja {version}",
    "error.message": "Coś poszło nie tak",
    "error.subtitle": "Wystąpił nieoczekiwany błąd",
    "error.tryAgain": "Spróbuj ponownie",
    "error.restart": "Jeśli problem się powtarza, uruchom aplikację ponownie",
    "ingredients.compatibleBody": "Twoje produkty są ze sobą kompatybilne",
    "ingredients.compatibleTitle": "Nie znaleziono konfliktów",
    "ingredients.compactConflict":
      "Możliwy konflikt: „{productA}” i „{productB}”.",
    "ingredients.conflictsDetected": "Wykryto konflikty składników: {count}",
    "ingredients.highSeverity": "Wysoka waga: {count}",
    "ingredients.reviewCombinations": "Sprawdź połączenia produktów",
    "ingredients.showLess": "Pokaż mniej",
    "ingredients.showMore": "Pokaż więcej: {count}",
    "language.en": "English",
    "language.pl": "Polski",
    "language.ua": "Українська",
    "language.section": "Język",
    "notFound.body": "Ten ekran nie istnieje.",
    "notFound.home": "Przejdź do ekranu głównego!",
    "routine.emptyBody":
      "Dodaj produkty do półki i przypisz je do rutyny, aby zacząć.",
    "routine.emptyTitle": "Twoja rutyna jest pusta.",
    "routine.evening": "Wieczór",
    "routine.goToShelf": "Przejdź do półki",
    "routine.morning": "Rano",
    "routine.title": "Moja rutyna",
    "settings.appearance": "Wygląd",
    "settings.auto": "Automatycznie",
    "settings.contactSupport": "Kontakt z pomocą",
    "settings.deleteAllData": "Usuń wszystkie dane",
    "settings.deleteAllDataBody":
      "To trwale usunie wszystkie produkty, wpisy dziennika, rutyny i historię. Tej akcji nie można cofnąć.",
    "settings.deleteFailed": "Usuwanie nie powiodło się",
    "settings.deleteFailedBody":
      "Nie udało się usunąć części danych lokalnych. Spróbuj ponownie.",
    "settings.detailedExplanations": "Szczegółowe alerty o konfliktach",
    "settings.detailedExplanationsBody":
      "Po wyłączeniu zobaczysz tylko krótkie ostrzeżenie z nazwami kosmetyków.",
    "settings.developer": "Deweloper",
    "settings.exportData": "Eksport danych",
    "settings.exportFailed": "Eksport nieudany",
    "settings.exportFailedBody":
      "Nie można wyeksportować danych. Spróbuj ponownie.",
    "settings.ingredientAnalysis": "Analiza składników",
    "settings.legal": "Informacje prawne",
    "settings.dark": "Ciemny",
    "settings.light": "Jasny",
    "settings.privacyPolicy": "Polityka prywatności",
    "settings.productsCount": "Produkty: {count}",
    "settings.rateApp": "Oceń aplikację",
    "settings.rateBody":
      "Dziękujemy za zainteresowanie. Ocena jest dostępna w aplikacjach mobilnych.",
    "settings.rateTitle": "Oceń nas",
    "settings.support": "Pomoc",
    "settings.supportSubject": "Pomoc Skincare Calendar",
    "settings.terms": "Regulamin",
    "shelf.addFirst": "Dodaj pierwszy produkt",
    "shelf.daysLeft": "Pozostało dni: {count}",
    "shelf.emptyBody":
      "Dodaj produkty pielęgnacyjne, aby śledzić daty ważności i budować rutynę.",
    "shelf.emptyTitle": "Twoja półka jest pusta",
    "shelf.expired": "Przeterminowano dni temu: {count}",
    "shelf.notOpened": "Jeszcze nie otwarto",
    "shelf.deleteTitle": "Usunąć produkt?",
    "shelf.deleteBody": "Usunąć {name} z półki i rutyn?",
    "shelf.title": "Moja półka",
    "tabs.routine": "Rutyna",
    "tabs.settings": "Ustawienia",
    "tabs.shelf": "Półka",
    "time.evening": "Wieczór",
    "time.morning": "Rano",
    unknownProduct: "Nieznany produkt",
  },
  ua: {
    "journal.tab": "Щоденник",
    "journal.title": "Щоденник шкіри",
    "journal.search": "Пошук засобів і спостережень",
    "journal.all": "Усі",
    "journal.products": "Косметика",
    "journal.edit": "Редагувати",
    "journal.menu": "Опції запису",
    "journal.date": "Дата",
    "journal.invalid": "Введіть дату (РРРР-ММ-ДД)",
    "journal.irritation": "Подразнення",
    "journal.stinging": "Пощипування",
    "journal.tightness": "Стягнутість",
    "journal.itch": "Свербіж",
    "journal.flaking": "Лущення шкіри голови",
    "journal.oilyRoots": "Жирність біля коренів",
    "journal.dryHair": "Сухе волосся",
    "journal.info": "Приватність",
    "journal.noResults": "Збігів немає.",
    "journal.intro": "Записуй, що змінилося на шкірі та коли.",
    "journal.privacy":
      "Cera зберігає записи локально й не надсилає їх на сервер.",
    "journal.prompt": "Що ти помітила?",
    "journal.trackPeriod": "Під час менструації",
    "journal.trackProduct": "Після нового засобу",
    "journal.promptPeriod":
      "Як почувалася твоя шкіра сьогодні під час менструації?",
    "journal.promptProduct": "Що ти помітила після використання нового засобу?",
    "journal.productRequired": "Назва нового засобу",
    "journal.earlier": "Попередні записи",
    "journal.earlierHint": "Ці записи збережено до поділу щоденника.",
    "journal.dryness": "Сухість",
    "journal.unchanged": "Без змін",
    "journal.redness": "Почервоніння",
    "journal.breakouts": "Висипання",
    "journal.period": "Менструація",
    "journal.product": "Новий засіб, використаний сьогодні (необов’язково)",
    "journal.note": "Нотатка (необов’язково)",
    "journal.history": "Історія",
    "area.label": "Категорія",
    "area.face": "Обличчя",
    "area.body": "Тіло",
    "area.scalp": "Волосся та шкіра голови",
    "area.unassigned": "Без категорії",
    "journal.chooseShelfProduct": "Виберіть засіб із полиці (необов’язково)",
    "journal.newEntry": "Новий запис",
    "settings.productTimelines": "Графіки після використання засобів",
    "settings.productTimelinesBody":
      "Приховує шкали часу, не видаляючи записи.",
    "journal.timelinePeriod": "Зміни шкіри під час менструації",
    "journal.timelineProduct": "Зміни шкіри після нового засобу",
    "journal.allProducts": "Усі засоби",
    "journal.allCategories": "Усі категорії",
    "journal.historyProduct": "Засіб",
    "journal.timelineHint": "Показано лише дні із записами.",
    "journal.empty": "Записів поки немає.",
    "journal.failed": "Не вдалося зберегти запис. Спробуй ще раз.",
    "journal.saved": "Запис збережено",
    "journal.delete": "Видалити запис за {date}?",
    "journal.loadFailed": "Не вдалося завантажити щоденник.",
    "journal.deleteFailed": "Не вдалося видалити запис. Спробуй ще раз.",
    "a11y.close": "Закрити",
    "a11y.previousMonth": "Попередній місяць",
    "a11y.nextMonth": "Наступний місяць",
    "a11y.openCalendar": "Відкрити календар використання",
    "a11y.previousDay": "Попередній день",
    "a11y.nextDay": "Наступний день",
    "add.addPhoto": "Додати фото",
    "add.brand": "Бренд",
    "add.brandPlaceholder": "напр. The Ordinary",
    "add.daily": "Щодня",
    "add.endDate": "Дата завершення",
    "add.frequency": "Частота",
    "add.indefinite": "Безстроково",
    "add.interval": "Інтервал",
    "add.noEndDate": "Без дати завершення",
    "add.catalogSuggestions": "Підказки товарів",
    "add.catalogMatchesAvailable": "Доступні підказки товарів",
    "add.noCatalogMatches": "У каталозі нічого не знайдено",
    "add.searchingCatalog": "Пошук у каталозі…",
    "add.paoMonths": "PAO (місяці)",
    "add.productName": "Назва продукту",
    "add.productNamePlaceholder": "напр. Niacinamide 10% + Zinc 1%",
    "add.repeatEvery": "Повторювати кожні",
    "add.routineTime": "Час рутини",
    "add.selectDate": "Виберіть дату",
    "add.specificDays": "Окремі дні",
    "add.startDate": "Дата початку",
    "add.title": "Додати продукт",
    "edit.title": "Редагувати засіб",
    "edit.action": "Редагувати: {name}",
    "edit.notFound": "Цього засобу більше немає на вашій полиці.",
    "calendar.noRoutineData": "Немає даних рутини за {date}",
    "calendar.noProductsUsed": "Цього дня продукти не використовувались",
    "calendar.title": "Календар використання",
    "common.cancel": "Скасувати",
    "common.days": "днів",
    "common.delete": "Видалити",
    "common.done": "Готово",
    "common.oops": "Ой!",
    "common.save": "Зберегти",
    "common.today": "Сьогодні",
    "common.version": "Версія {version}",
    "error.message": "Щось пішло не так",
    "error.subtitle": "Сталася неочікувана помилка",
    "error.tryAgain": "Спробувати ще раз",
    "error.restart": "Якщо проблема повторюється, перезапустіть застосунок",
    "ingredients.compatibleBody": "Ваші продукти сумісні між собою",
    "ingredients.compatibleTitle": "Конфліктів не знайдено",
    "ingredients.compactConflict":
      "Можливий конфлікт: «{productA}» і «{productB}».",
    "ingredients.conflictsDetected": "Виявлено конфлікти інгредієнтів: {count}",
    "ingredients.highSeverity": "Висока серйозність: {count}",
    "ingredients.reviewCombinations": "Перевірте поєднання продуктів",
    "ingredients.showLess": "Показати менше",
    "ingredients.showMore": "Показати ще: {count}",
    "language.en": "English",
    "language.pl": "Polski",
    "language.ua": "Українська",
    "language.section": "Мова",
    "notFound.body": "Цього екрана не існує.",
    "notFound.home": "Перейти на головний екран!",
    "routine.emptyBody":
      "Додайте продукти на полицю та призначте їх до рутини, щоб почати.",
    "routine.emptyTitle": "Ваша рутина порожня.",
    "routine.evening": "Вечір",
    "routine.goToShelf": "Перейти до полиці",
    "routine.morning": "Ранок",
    "routine.title": "Моя рутина",
    "settings.appearance": "Вигляд",
    "settings.auto": "Автоматично",
    "settings.contactSupport": "Зв’язатися з підтримкою",
    "settings.deleteAllData": "Видалити всі дані",
    "settings.deleteAllDataBody":
      "Це назавжди видалить усі продукти, записи щоденника, рутини та історію. Цю дію не можна скасувати.",
    "settings.deleteFailed": "Не вдалося видалити дані",
    "settings.deleteFailedBody":
      "Не вдалося видалити частину локальних даних. Спробуйте ще раз.",
    "settings.detailedExplanations": "Детальні попередження про конфлікти",
    "settings.detailedExplanationsBody":
      "Якщо вимкнути, залишиться лише коротке попередження з назвами засобів.",
    "settings.developer": "Розробник",
    "settings.exportData": "Експорт даних",
    "settings.exportFailed": "Помилка експорту",
    "settings.exportFailedBody":
      "Не вдалося експортувати дані. Спробуйте ще раз.",
    "settings.ingredientAnalysis": "Аналіз інгредієнтів",
    "settings.legal": "Правова інформація",
    "settings.dark": "Темна",
    "settings.light": "Світла",
    "settings.privacyPolicy": "Політика конфіденційності",
    "settings.productsCount": "Продуктів: {count}",
    "settings.rateApp": "Оцінити застосунок",
    "settings.rateBody":
      "Дякуємо за інтерес. Оцінювання доступне в мобільних застосунках.",
    "settings.rateTitle": "Оцініть нас",
    "settings.support": "Підтримка",
    "settings.supportSubject": "Підтримка Skincare Calendar",
    "settings.terms": "Умови використання",
    "shelf.addFirst": "Додати перший продукт",
    "shelf.daysLeft": "Залишилось днів: {count}",
    "shelf.emptyBody":
      "Додайте продукти догляду, щоб відстежувати терміни придатності та будувати рутину.",
    "shelf.emptyTitle": "Ваша полиця порожня",
    "shelf.expired": "Прострочено днів тому: {count}",
    "shelf.notOpened": "Ще не відкрито",
    "shelf.deleteTitle": "Видалити продукт?",
    "shelf.deleteBody": "Видалити {name} з полиці та рутин?",
    "shelf.title": "Моя полиця",
    "tabs.routine": "Рутина",
    "tabs.settings": "Налаштування",
    "tabs.shelf": "Полиця",
    "time.evening": "Вечір",
    "time.morning": "Ранок",
    unknownProduct: "Невідомий продукт",
  },
} satisfies Record<AppLocale, Record<TranslationKey, string>>;

const intlLocaleTags = {
  en: "en-US",
  pl: "pl-PL",
  ua: "uk-UA",
} satisfies Record<AppLocale, string>;

const dateFormatOptions = {
  dayMonth: { day: "numeric", month: "long", year: "numeric" },
  shortDayMonth: { day: "numeric", month: "short" },
  longDayMonth: { weekday: "long", day: "numeric", month: "long" },
  monthYear: { month: "long", year: "numeric" },
  productDate: { day: "2-digit", month: "short", year: "numeric" },
  weekdayShort: { weekday: "short" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateFormatKey = keyof typeof dateFormatOptions;

const normalizeLocale = (value?: string | null): AppLocale | null => {
  if (!value) return null;

  const language = value.toLowerCase().split(/[-_]/)[0];
  if (language === "uk" || language === "ua") return "ua";
  if (SUPPORTED_LOCALES.includes(language as AppLocale))
    return language as AppLocale;

  return null;
};

const getSystemLocale = (): AppLocale => {
  if (typeof navigator !== "undefined") {
    const navigatorLocale = normalizeLocale(navigator.language);
    if (navigatorLocale) return navigatorLocale;
  }

  const intlLocale = normalizeLocale(
    Intl.DateTimeFormat().resolvedOptions().locale,
  );
  return intlLocale ?? "en";
};

const interpolate = (template: string, params?: TranslationParams) => {
  if (!params) return template;

  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    String(params[key] ?? `{${key}}`),
  );
};

export const [IntlProvider, useIntl] = createContextHook(() => {
  const [locale, setLocaleState] = useState<AppLocale>(getSystemLocale);
  const [isLocaleReady, setIsLocaleReady] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const storedLocale = await AsyncStorage.getItem(STORAGE_KEY);
        const normalizedLocale = normalizeLocale(storedLocale);
        if (normalizedLocale) {
          setLocaleState(normalizedLocale);
        }
      } catch (err) {
        console.error("Failed to read locale from AsyncStorage", err);
      } finally {
        setIsLocaleReady(true);
      }
    })();
  }, []);

  const setLocale = useCallback(async (nextLocale: AppLocale) => {
    setLocaleState(nextLocale);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, nextLocale);
    } catch (err) {
      console.error("Failed to save locale to AsyncStorage", err);
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) => {
      return interpolate(
        translations[locale][key] ?? translations.en[key],
        params,
      );
    },
    [locale],
  );

  const dateFormatters = useMemo(
    () => ({
      dayMonth: new Intl.DateTimeFormat(
        intlLocaleTags[locale],
        dateFormatOptions.dayMonth,
      ),
      shortDayMonth: new Intl.DateTimeFormat(
        intlLocaleTags[locale],
        dateFormatOptions.shortDayMonth,
      ),
      longDayMonth: new Intl.DateTimeFormat(
        intlLocaleTags[locale],
        dateFormatOptions.longDayMonth,
      ),
      monthYear: new Intl.DateTimeFormat(
        intlLocaleTags[locale],
        dateFormatOptions.monthYear,
      ),
      productDate: new Intl.DateTimeFormat(
        intlLocaleTags[locale],
        dateFormatOptions.productDate,
      ),
      weekdayShort: new Intl.DateTimeFormat(
        intlLocaleTags[locale],
        dateFormatOptions.weekdayShort,
      ),
    }),
    [locale],
  );

  const formatDate = useCallback(
    (date: Date, formatKey: DateFormatKey) => {
      return dateFormatters[formatKey].format(date);
    },
    [dateFormatters],
  );

  return useMemo(
    () => ({
      locale,
      isLocaleReady,
      locales: SUPPORTED_LOCALES,
      setLocale,
      t,
      formatDate,
    }),
    [locale, isLocaleReady, setLocale, t, formatDate],
  );
});
