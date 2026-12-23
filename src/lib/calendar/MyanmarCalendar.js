import { BuddhistCalendar, ANIMALS, SEASONS, WEEK_DAYS, TITHI_PALI } from "./BuddhistCalendar";
import { ceMmDateTime } from "./ceMmDateTime";

/**
 * Map Myanmar month (mm), moon phase (mp), and year type (myt) to Vinaya
 * season (1=Hemanta, 2=Gimhāna, 3=Vassāna), fortnight position (sNumber),
 * and season total (sTotal: 8 or 10).
 */
function getVinayaSeasonInfo(my, mm, mp, myt) {
  const isWaxingOrFull = mp <= 1;
  // Tabaung waning/new (mm=12, mp>=2), Late Tagu (mm=13), and Late Kason (mm=14)
  // belong to the Gimhāna season of the upcoming Myanmar year (my + 1).
  const gimhaYearMyt =
    mm === 13 || mm === 14 || (!isWaxingOrFull && mm === 12)
      ? ceMmDateTime.cal_my(my + 1).myt
      : myt;
  const gimhaTotal = gimhaYearMyt > 0 ? 10 : 8;

  if (isWaxingOrFull) {
    switch (mm) {
      case 9: return { lunarSeason: 1, sNumber: 2, sTotal: 8 };
      case 10: return { lunarSeason: 1, sNumber: 4, sTotal: 8 };
      case 11: return { lunarSeason: 1, sNumber: 6, sTotal: 8 };
      case 12: return { lunarSeason: 1, sNumber: 8, sTotal: 8 };
      case 1:
      case 13: return { lunarSeason: 2, sNumber: 2, sTotal: gimhaTotal };
      case 2:
      case 14: return { lunarSeason: 2, sNumber: 4, sTotal: gimhaTotal };
      case 3: return { lunarSeason: 2, sNumber: 6, sTotal: gimhaTotal };
      case 0: return { lunarSeason: 2, sNumber: 8, sTotal: 10 };
      case 4: return { lunarSeason: 2, sNumber: gimhaTotal, sTotal: gimhaTotal };
      case 5: return { lunarSeason: 3, sNumber: 2, sTotal: 8 };
      case 6: return { lunarSeason: 3, sNumber: 4, sTotal: 8 };
      case 7: return { lunarSeason: 3, sNumber: 6, sTotal: 8 };
      default: return { lunarSeason: 3, sNumber: 8, sTotal: 8 };
    }
  }

  switch (mm) {
    case 8: return { lunarSeason: 1, sNumber: 1, sTotal: 8 };
    case 9: return { lunarSeason: 1, sNumber: 3, sTotal: 8 };
    case 10: return { lunarSeason: 1, sNumber: 5, sTotal: 8 };
    case 11: return { lunarSeason: 1, sNumber: 7, sTotal: 8 };
    case 12: return { lunarSeason: 2, sNumber: 1, sTotal: gimhaTotal };
    case 1:
    case 13: return { lunarSeason: 2, sNumber: 3, sTotal: gimhaTotal };
    case 2:
    case 14: return { lunarSeason: 2, sNumber: 5, sTotal: gimhaTotal };
    case 3: return { lunarSeason: 2, sNumber: 7, sTotal: gimhaTotal };
    case 0: return { lunarSeason: 2, sNumber: 9, sTotal: 10 };
    case 4: return { lunarSeason: 3, sNumber: 1, sTotal: 8 };
    case 5: return { lunarSeason: 3, sNumber: 3, sTotal: 8 };
    case 6: return { lunarSeason: 3, sNumber: 5, sTotal: 8 };
    default: return { lunarSeason: 3, sNumber: 7, sTotal: 8 };
  }
}

export class MyanmarCalendar extends BuddhistCalendar {
  constructor(config) {
    super(config);
  }

  getDateDetails(date) {
    const mmDate = new ceMmDateTime(ceMmDateTime.u2j(date.getTime() / 1000.0));
    
    // 1. Tithi / Lunar Day Mapping
    const fd = mmDate.fd(); // Fortnight day (1 to 15)
    const tithiWord = TITHI_PALI[Math.min(fd, 15)] || TITHI_PALI[15];

    // 2. Weekday
    const weekDay = WEEK_DAYS[date.getDay()];

    // 3. Animal Mapping (Aligned with Pali cycle using JS Date equivalent)
    const bY = date.getFullYear() + (date.getMonth() >= 4 ? 544 : 543);
    const animal = ANIMALS[bY % 12];

    // 4. Season Mapping based on Vinaya (Pūrṇimānta) reckoning
    const { lunarSeason } = getVinayaSeasonInfo(mmDate.my, mmDate.mm, mmDate.mp, mmDate.myt);
    const season = SEASONS[lunarSeason];

    // 5. Month Name
    const mName = mmDate.M(); 

    // 6. Moon Phase & Paksha
    const mp = mmDate.mp; // 0=wax, 1=full, 2=wan, 3=new
    const paksha = mp <= 1 ? "Sukka pakkhe" : "Kanha pakkhe";
    const isUposathaDay = mp === 1 || mp === 3;

    // 7. Pali Chant Generation
    const paliChant = `Ayaṃ\n${animal} saṃvacchare\n${season} utu asmiṃ utumhi\n${mName} māsassa\n${paksha}\n${tithiWord}\n${weekDay}\nidanti daṭṭhabbaṃ.`;

    return {
      animal,
      season,
      mName,
      tithiWord,
      weekDay,
      paksha,
      tithi: fd,
      bY: mmDate.my,
      paliChant,
      sun: this.getSunTimes(date),
      isUposatha: isUposathaDay,
      moonPhase: mp === 1 ? 'full' : mp === 3 ? 'new' : null
    };
  }

  getVesakDate(year) {
    const uposathas = this.getUposathasForYear(year);
    const vesak = uposathas.find(u => (u.mm === 2 || u.mm === 14) && u.phase === 'full');
    return vesak ? vesak.date : super.getVesakDate(year);
  }

  getUposathasForYear(year) {
    const uposathas = [];
    for (let m = 0; m < 12; m++) {
      for (let d = 1; d <= 31; d++) {
        const jsDate = new Date(year, m, d);
        if (jsDate.getMonth() !== m) continue;
        const mmDate = new ceMmDateTime(ceMmDateTime.u2j(jsDate.getTime() / 1000.0));
        if (mmDate.mp === 1 || mmDate.mp === 3) {
          const { lunarSeason, sNumber, sTotal } = getVinayaSeasonInfo(
            mmDate.my,
            mmDate.mm,
            mmDate.mp,
            mmDate.myt
          );
          const mDays = mmDate.mlen();
          const phase = mmDate.mp === 1 ? "full" : "new";
          let event;
          if (phase === "full") {
            if (mmDate.mm === 11) event = "magha";
            else if (mmDate.mm === 2 || mmDate.mm === 14) event = "vesakha";
            else if (mmDate.mm === 4) event = "asalha";
            else if (mmDate.mm === 7) event = "pavarana";
          }
          uposathas.push({
            date: jsDate,
            phase,
            mDays,
            mName: mmDate.M(),
            mm: mmDate.mm,
            myt: mmDate.myt,
            lunarSeason,
            sTotal,
            sNumber,
            uDays: phase === "full" ? 15 : (mDays === 29 ? 14 : 15),
            ...(event ? { event } : {}),
          });
        }
      }
    }

    uposathas.sort((a, b) => a.date - b.date);
    return uposathas;
  }

  getEvents(year) {
    const events =[];
    // Include major religious events
    this.getUposathasForYear(year).filter(u => u.event).forEach(u => {
      events.push({
        date: u.date,
        event: {
          magha: "Magha Puja",
          vesakha: "Vesak Day",
          asalha: "Asalha Puja",
          pavarana: "Pavarana Day"
        }[u.event],
        country: "Myanmar"
      });
    });

    for (let m = 0; m < 12; m++) {
      for (let d = 1; d <= 31; d++) {
        const jsDate = new Date(year, m, d);
        if (jsDate.getMonth() !== m) continue;
        const mmDate = new ceMmDateTime(ceMmDateTime.u2j(jsDate.getTime() / 1000.0));
        const holidays = mmDate.holidays();
        if (holidays && holidays.length > 0) {
          holidays.forEach(h => {
            if (!events.find(e => e.date.getTime() === jsDate.getTime() && e.event === h)) {
              events.push({
                date: jsDate,
                event: h,
                country: "Myanmar"
              });
            }
          });
        }
      }
    }
    return events;
  }
}
