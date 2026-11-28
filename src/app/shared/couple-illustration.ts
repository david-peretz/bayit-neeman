import { ChangeDetectionStrategy, Component } from '@angular/core';

/** איור מקורי: זוג מתחת לחופה, מול ירח מלא וקו רקיע. */
@Component({
  selector: 'app-couple-illustration',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 560 520" role="img" aria-label="איור של חתן וכלה עומדים מתחת לחופה">
      <defs>
        <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#f6dfa6" stop-opacity=".55" />
          <stop offset="1" stop-color="#f6dfa6" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="veil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff" stop-opacity=".95" />
          <stop offset="1" stop-color="#ffffff" stop-opacity=".35" />
        </linearGradient>
      </defs>

      <!-- כוכבים -->
      <g fill="#f3e6c3">
        <circle cx="38" cy="60" r="2" /><circle cx="92" cy="22" r="1.4" /><circle cx="150" cy="52" r="1.6" />
        <circle cx="478" cy="30" r="2" /><circle cx="528" cy="78" r="1.5" /><circle cx="420" cy="58" r="1.3" />
        <circle cx="20" cy="190" r="1.4" /><circle cx="545" cy="210" r="1.8" /><circle cx="60" cy="300" r="1.2" />
        <circle cx="505" cy="330" r="1.3" />
      </g>

      <!-- ירח -->
      <circle cx="280" cy="292" r="215" fill="url(#moonGlow)" />
      <circle cx="280" cy="292" r="150" fill="#f3d79b" />
      <circle cx="280" cy="292" r="150" fill="#fff6dc" opacity=".35" />

      <!-- אופק וקו רקיע רחוק -->
      <rect x="-2000" y="440" width="4560" height="80" fill="#24396a" />
      <path d="M22 440v-14h30v-12h22v26zm96 0v-28a16 16 0 0 1 32 0v28zm60 0v-18h30v18zm200 0v-20h26v-16a13 13 0 0 1 26 0v36zm96 0v-12h28v12z" fill="#24396a" />

      <!-- אדמה -->
      <path d="M-2000 456C-900 452 60 432 280 432s1180 20 2280 24v64h-4560z" fill="#1c2f58" />
      <ellipse cx="280" cy="474" rx="150" ry="13" fill="#0f1930" opacity=".45" />

      <!-- מוטות אחוריים -->
      <g fill="#a98434">
        <rect x="160" y="96" width="6" height="352" rx="3" />
        <rect x="394" y="96" width="6" height="352" rx="3" />
      </g>

      <!-- גג החופה -->
      <path d="M96 118 163 86h234l67 32z" fill="#e7ebf3" />

      <!-- החתן -->
      <g>
        <!-- מכנסיים ונעליים -->
        <path d="M214 372h54l-3 96h-20l-4-70-4 70h-20z" fill="#0f1930" />
        <path d="M212 464h26v9h-30c0-5 1-9 4-9zm32 0h24c3 0 4 4 4 9h-28z" fill="#0a1122" />
        <!-- ז'קט -->
        <path d="M209 262c4-10 16-15 31-15s27 5 31 15l5 122h-74z" fill="#16233f" />
        <!-- חולצה ועניבה -->
        <path d="M229 248h22l-11 46z" fill="#ffffff" />
        <path d="M238 254h4l3 30-5 8-5-8z" fill="#2b5ba8" />
        <!-- יד שמושטת אל הכלה -->
        <path d="M262 262c8 4 12 12 14 22l10 48-10 5-22-52z" fill="#1b2b4d" />
        <circle cx="284" cy="336" r="7" fill="#e2b48f" />
        <!-- יד שנייה -->
        <path d="M211 262c-7 6-9 16-9 26v62h13l4-70z" fill="#1b2b4d" />
        <circle cx="208" cy="356" r="7" fill="#e2b48f" />
        <!-- ראש, זקן וכיפה -->
        <rect x="233" y="232" width="14" height="18" rx="5" fill="#d7a780" />
        <circle cx="240" cy="216" r="23" fill="#e2b48f" />
        <path d="M218 214c1 16 9 27 22 27s21-11 22-27c-4 7-12 11-22 11s-18-4-22-11z" fill="#4a3324" />
        <path d="M218 212c0-14 10-25 22-25s22 11 22 25c-2-5-5-9-9-11-8 3-18 3-26 0-4 2-7 6-9 11z" fill="#4a3324" />
        <path d="M225 198c3-8 8-12 15-12s12 4 15 12c-9-4-21-4-30 0z" fill="#0f1930" />
      </g>

      <!-- הכלה -->
      <g>
        <!-- הינומה מאחור -->
        <path d="M303 214c-2-18 10-31 26-31s28 13 26 31c8 60 26 150 44 238h-74z" fill="url(#veil)" />
        <!-- שמלה -->
        <path d="M300 268c4-10 14-15 27-15s23 5 27 15l4 52c14 44 26 96 34 148H270c5-52 14-104 26-148z" fill="#ffffff" />
        <path d="M312 330c-8 40-14 86-16 138M340 330c8 40 16 86 20 138" fill="none" stroke="#dfe4ee" stroke-width="2.5" stroke-linecap="round" />
        <path d="M298 318h60l1 10h-62z" fill="#c8a04a" />
        <!-- יד שמושטת אל החתן -->
        <path d="M303 268c-8 6-11 14-12 24l-7 40 10 4 20-50z" fill="#f4f6fa" />
        <!-- יד שנייה -->
        <path d="M352 268c7 6 9 16 9 26l2 58h-12l-6-66z" fill="#f4f6fa" />
        <circle cx="357" cy="358" r="7" fill="#e8bc9a" />
        <!-- זר קטן -->
        <g>
          <circle cx="352" cy="352" r="9" fill="#7b1e3a" /><circle cx="364" cy="350" r="8" fill="#9a2c4c" />
          <circle cx="358" cy="342" r="8" fill="#b54a68" /><circle cx="347" cy="343" r="6" fill="#9a2c4c" />
          <path d="M350 360l-4 16M358 362l2 16" stroke="#1f6b4a" stroke-width="3" stroke-linecap="round" />
        </g>
        <!-- ראש וכיסוי -->
        <rect x="321" y="238" width="13" height="17" rx="5" fill="#dcae8b" />
        <circle cx="328" cy="224" r="21" fill="#e8bc9a" />
        <path d="M306 226c-3-18 8-33 22-33s25 15 22 33c-3-11-12-18-22-18s-19 7-22 18z" fill="#ffffff" />
        <path d="M309 210c5-9 12-13 19-13s14 4 19 13" fill="none" stroke="#c8a04a" stroke-width="2.5" stroke-linecap="round" />
      </g>

      <!-- וילון החופה הקדמי -->
      <path d="M96 118h368v34q-30.7 26-61.3 0-30.7 26-61.3 0-30.7 26-61.4 0-30.7 26-61.3 0-30.7 26-61.4 0-30.6 26-61.3 0z" fill="#fbfaf5" />
      <path d="M96 128h368v5H96zm0 9h368v2.5H96z" fill="#2b5ba8" />
      <g fill="#c8a04a">
        <circle cx="126.7" cy="170" r="3.2" /><circle cx="188" cy="170" r="3.2" /><circle cx="249.3" cy="170" r="3.2" />
        <circle cx="310.7" cy="170" r="3.2" /><circle cx="372" cy="170" r="3.2" /><circle cx="433.3" cy="170" r="3.2" />
      </g>

      <!-- מוטות קדמיים -->
      <g fill="#c8a04a">
        <rect x="92" y="108" width="8" height="366" rx="4" />
        <rect x="460" y="108" width="8" height="366" rx="4" />
        <circle cx="96" cy="104" r="7" /><circle cx="464" cy="104" r="7" />
      </g>
    </svg>
  `,
  styles: `
    :host { display: block; }
    svg { width: 100%; height: auto; overflow: visible; }
  `,
})
export class CoupleIllustration {}
