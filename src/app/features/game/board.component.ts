import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BoardCell, buildSpokes, HUB_RADIUS } from '../../core/models/board';
import { CATEGORIES, CategoryId } from '../../core/models/models';

@Component({
  selector: 'app-board',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg viewBox="-300 -300 600 600" class="board" xmlns="http://www.w3.org/2000/svg">
      <!-- fondo del tablero -->
      <circle cx="0" cy="0" r="290" fill="#143b4a"/>
      <circle cx="0" cy="0" r="286" fill="none" stroke="#0c2c38" stroke-width="3"/>

      <!-- franjas de fondo de los brazos -->
      @for (f of spokeFills; track $index) {
        <path [attr.d]="f.d" [attr.fill]="f.color" opacity="0.22"/>
      }

      <!-- casillas de los brazos -->
      @for (cell of spokeCells; track $index) {
        <g [attr.transform]="cellTransform(cell)">
          <rect [attr.x]="-cell.size/2" [attr.y]="-cell.size/2"
                [attr.width]="cell.size" [attr.height]="cell.size" rx="7"
                [attr.fill]="color(cell.category)" stroke="#fff" stroke-width="1.5" opacity="0.9"/>
        </g>
      }

      <!-- casillas del anillo -->
      @for (cell of cells(); track cell.index) {
        <g [attr.transform]="cellTransform(cell)"
           [class.clickable]="isDest(cell.index)"
           (click)="isDest(cell.index) && destClick.emit(cell.index)">
          @if (isDest(cell.index)) {
            <rect [attr.x]="-cell.size/2 - 5" [attr.y]="-cell.size/2 - 5"
                  [attr.width]="cell.size + 10" [attr.height]="cell.size + 10" rx="10"
                  fill="none" stroke="#ffe08a" stroke-width="3" class="dest-ring"/>
          }
          @if (cell.kind === 'roll') {
            <rect [attr.x]="-cell.size/2" [attr.y]="-cell.size/2"
                  [attr.width]="cell.size" [attr.height]="cell.size" rx="7"
                  fill="#ffffff" stroke="#cfd4dd" stroke-width="1.5"/>
            <text x="0" y="0" text-anchor="middle" dominant-baseline="central"
                  font-size="8" font-weight="700" fill="#0c2c38" transform="rotate(0)">↻</text>
          } @else {
            <rect [attr.x]="-cell.size/2" [attr.y]="-cell.size/2"
                  [attr.width]="cell.size" [attr.height]="cell.size" rx="7"
                  [attr.fill]="color(cell.category)" stroke="#fff"
                  [attr.stroke-width]="cell.kind === 'wedge' ? 3 : 1.5"
                  [class.won]="cell.kind === 'wedge' && wedges().includes(cell.category!)"
                  [class.wedge]="cell.kind === 'wedge'"/>
          }
        </g>
      }

      <!-- centro hexagonal -->
      <circle cx="0" cy="0" [attr.r]="hubR" fill="#0c2c38" stroke="#fff" stroke-width="2"/>
      @for (seg of hexSegments; track $index) {
        <path [attr.d]="seg.d" [attr.fill]="seg.color" opacity="0.9"/>
      }
      <circle cx="0" cy="0" r="16" fill="#0c2c38" stroke="#fff" stroke-width="1.5"/>

      <!-- ficha -->
      @if (token()) {
        <g class="token" [style.transform]="tokenTransform()">
          <circle r="13" fill="#fff" stroke="#0c2c38" stroke-width="2"/>
          <circle r="6" [attr.fill]="tokenColor()"/>
        </g>
      }
    </svg>
  `,
  styles: [`
    .board { width: 100%; max-width: 720px; display: block; margin: 0 auto; }
    .wedge { transition: filter .4s, stroke .4s; }
    .wedge.won { filter: drop-shadow(0 0 8px #ffe08a); stroke: #ffe08a; }
    .token { transition: transform .55s cubic-bezier(.34,1.4,.5,1); }
    .dest-ring { animation: destPulse 1s ease-in-out infinite; }
    @keyframes destPulse { 50% { opacity: .35; } }
    .clickable { cursor: pointer; }
    .clickable:hover .dest-ring { stroke-width: 4.5; opacity: 1; }
  `],
})
export class BoardComponent {
  cells = input.required<BoardCell[]>();
  position = input<number>(0);
  wedges = input<CategoryId[]>([]);
  token = input<boolean>(true);
  /** índices de casilla destino a resaltar (-1 = ninguno) */
  highlightCW = input<number>(-1);
  highlightCCW = input<number>(-1);
  /** emite el índice de la casilla destino al hacer clic en ella */
  destClick = output<number>();

  isDest(index: number): boolean {
    return index === this.highlightCW() || index === this.highlightCCW();
  }

  hubR = HUB_RADIUS;
  private spokes = buildSpokes();
  spokeCells = this.spokes.wedge;
  spokeFills = this.spokes.fills;

  hexSegments = (() => {
    const cols = ['#2196f3', '#ec407a', '#ffca28', '#43a047', '#ff7043', '#8d6e63'];
    const r = HUB_RADIUS;
    const segs: { d: string; color: string }[] = [];
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * 2 * Math.PI - Math.PI / 2;
      const a1 = ((i + 1) / 6) * 2 * Math.PI - Math.PI / 2;
      segs.push({
        d: `M0 0 L${(Math.cos(a0) * r).toFixed(1)} ${(Math.sin(a0) * r).toFixed(1)} A${r} ${r} 0 0 1 ${(Math.cos(a1) * r).toFixed(1)} ${(Math.sin(a1) * r).toFixed(1)} Z`,
        color: cols[i],
      });
    }
    return segs;
  })();

  cellTransform(cell: BoardCell): string {
    return `translate(${cell.x.toFixed(1)} ${cell.y.toFixed(1)}) rotate(${cell.angleDeg.toFixed(1)})`;
  }

  color(id: CategoryId | null): string {
    return id ? (CATEGORIES.find(c => c.id === id)?.color ?? '#888') : '#888';
  }

  private cellAt(pos: number): BoardCell | undefined {
    return this.cells().find(c => c.index === pos);
  }

  tokenTransform(): string {
    const cell = this.cellAt(this.position());
    return cell ? `translate(${cell.x}px, ${cell.y}px)` : 'translate(0px, -250px)';
  }

  tokenColor(): string {
    const cell = this.cellAt(this.position());
    return cell ? this.color(cell.category) : '#2196f3';
  }
}
