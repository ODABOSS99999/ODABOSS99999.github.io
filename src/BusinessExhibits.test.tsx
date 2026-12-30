import { render,screen,fireEvent } from '@testing-library/react';
import { describe,it,expect,vi } from 'vitest';
import BusinessExhibits,{businessCaseSources,businessExhibitNames} from './BusinessExhibits';

describe('Business room exhibit experiences', () => {
 it('provides a real section for every direct exhibit hit, including keyboard focus',()=>{
   render(<BusinessExhibits navigate={vi.fn()}/>);
   for (const id of Object.keys(businessExhibitNames)) {
     const node=document.getElementById(id);
     expect(node).not.toBeNull();
     expect(node?.tabIndex).toBe(-1);
   }
   fireEvent.click(screen.getByRole('button',{name:'Operations ledger'}));
   expect(document.activeElement?.id).toBe('business-printing');
 });
 it('preserves real local image/source mapping and distinct published records',()=>{
   render(<BusinessExhibits navigate={vi.fn()}/>);
   expect(new Set(businessCaseSources.map(c=>c.source)).size).toBe(3);
   for (const item of businessCaseSources) {
     expect(item.verifiedRecord).toBe(true);
     expect(document.getElementById(item.id)?.querySelector('a')?.href).toBe(item.source);
     expect(document.getElementById(item.id)?.querySelector('img')?.getAttribute('src')).toBe(item.image);
   }
 });
 it('allows inspecting operations stages and keeps navigation local',()=>{
   const navigate=vi.fn();render(<BusinessExhibits navigate={navigate}/>);
   fireEvent.click(screen.getByRole('button',{name:'03 Fulfill'}));
   expect(screen.getByRole('heading',{name:'Fulfillment'})).toBeTruthy();
   expect(screen.getByRole('button',{name:'03 Fulfill'}).getAttribute('aria-pressed')).toBe('true');
   fireEvent.click(screen.getByRole('link',{name:'Explore my engineering work'}));
   expect(navigate).toHaveBeenCalledWith('engineering');
 });
});
