import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CATEGORIES, CategoryId } from '../../core/models/models';

/** Las 6 categorías clásicas que dan quesito, en orden. */
const WEDGE_ORDER: CategoryId[] = [
  'geography', 'entertainment', 'history', 'art', 'science', 'sports',
];

const R = 30; // radio base de los paths; el viewBox escala al tamaño CSS

@Component({
  selector: 'app-wedge-pie',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg viewBox="-33 -33 66 66" class="pie" [style.width.px]="size()" xmlns="http://www.w3.org/2000/svg">
      @for (seg of segments; track seg.cat) {
        <path [attr.d]="seg.d"
              [attr.fill]="won().includes(seg.cat) ? seg.color : 'rgba(255,255,255,0.07)'"
              [attr.stroke]="won().includes(seg.cat) ? '#fff' : 'rgba(255,255,255,0.18)'"
              stroke-width="1.5"
              [class.won]="won().includes(seg.cat)" class="seg"/>
      }
      <circle cx="0" cy="0" r="8" fill="#0c1020" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>
    </svg>
  `,
  styles: [`
    .pie { display: block; }
    .seg { transition: fill .5s, stroke .5s; }
    .seg.won { filter: drop-shadow(0 0 3px currentColor); }
  `],
})
export class WedgePieComponent {
  /** categorías ya ganadas */
  won = input<CategoryId[]>([]);
  /** lado del quesito en px (ancho del SVG) */
  size = input<number>(56);

  segments = WEDGE_ORDER.map((cat, i) => {
    const a0 = (i / 6) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / 6) * 2 * Math.PI - Math.PI / 2;
    const x0 = (Math.cos(a0) * R).toFixed(2), y0 = (Math.sin(a0) * R).toFixed(2);
    const x1 = (Math.cos(a1) * R).toFixed(2), y1 = (Math.sin(a1) * R).toFixed(2);
    return {
      cat,
      color: CATEGORIES.find(c => c.id === cat)?.color ?? '#888',
      d: `M0 0 L${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} Z`,
    };
  });
}
