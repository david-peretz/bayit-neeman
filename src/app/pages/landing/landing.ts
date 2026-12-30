import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CoupleIllustration } from '../../shared/couple-illustration';
import { Logo } from '../../shared/logo';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, Logo, CoupleIllustration],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
})
export class Landing {
  protected readonly steps = [
    {
      letter: 'א',
      title: 'ממלאים טופס',
      text: 'כמה דקות: פרטים אישיים וכמה מילים עליכם ועל מה שאתם מחפשים. אפשר לצרף ממליצים שמכירים אתכם.',
    },
    {
      letter: 'ב',
      title: 'הצוות מחפש התאמה',
      text: 'צוות השידוכים מכיר את הקהילה. הוא עובר על הכרטיסים ומחפש מי באמת מתאים לכם.',
    },
    {
      letter: 'ג',
      title: 'מקבלים הצעה אישית',
      text: 'כשיש רעיון, שדכן מהצוות מתקשר אליכם. הפרטים שלכם עוברים לצד השני רק אחרי שאמרתם כן.',
    },
  ];

  protected readonly promises = [
    { title: 'אין גלישה במאגר', text: 'נרשמים לא רואים נרשמים אחרים. אין חיפוש ואין דפדוף בתמונות.' },
    { title: 'רק צוות השידוכים רואה', text: 'הכרטיס והתמונה פתוחים לצוות בלבד. שם מלא, טלפון ותמונה נחשפים למי שהוצע לכם רק אחרי ששניכם הסכמתם.' },
    { title: 'הורים ממלאים רק בהסכמה', text: 'אפשר למלא עבור בן או בת, כשהם יודעים על כך ומסכימים.' },
    { title: 'מעדכנים ומוחקים מתי שרוצים', text: 'בסיום ההרשמה מקבלים קישור אישי, ודרכו אפשר לעדכן את הכרטיס או למחוק אותו.' },
  ];
}
