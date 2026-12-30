import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App2D';
import { destinations } from './content';
import { isRoom } from './portfolioRoomConfig';
import * as instagramMedia from './instagramMedia';

const audio = vi.hoisted(() => ({ start: vi.fn(async () => {}), pause: vi.fn(async () => {}), volume: vi.fn(), dispose: vi.fn(async () => {}) }));
vi.mock('./audio', () => ({ RoomAudio: class { start = audio.start; pause = audio.pause; volume = audio.volume; dispose = audio.dispose; } }));

beforeEach(() => localStorage.setItem('mcgowen-room-visited', '1'));

describe('library navigation', () => {
  it('opens unknown URLs in a focused recovery dialog',async()=>{
    history.replaceState({},'', '/missing-collection');const user=userEvent.setup();render(<App/>);
    const dialog=screen.getByRole('dialog',{name:'A little lost?'});
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole('heading',{name:'A little lost?'}));
    await user.click(screen.getByRole('button',{name:'Return to the library'}));
    await waitFor(()=>expect(location.pathname).toBe('/'));
    expect(screen.queryByRole('dialog',{name:'A little lost?'})).toBeNull();
  });
  it.each(destinations)('opens $title and returns through its collection EXIT', async destination => {
    const user=userEvent.setup();history.replaceState({},'', '/');render(<App/>);
    expect(screen.queryByRole('banner')).toBeNull();
    await user.click(screen.getByRole('button',{name:destination.title}));
    await waitFor(()=>expect(location.pathname).toBe(`/${destination.id}`));
    if(isRoom(destination.id))await user.click(await screen.findByRole('button',{name:'View full portfolio'}));
    // The first collection is loaded on demand and may need time to compile in tests.
    const dialog=await screen.findByRole('dialog',{name:new RegExp(`^${destination.title}`)});
    const heading=dialog.querySelector('#section-title');
    await waitFor(()=>expect(document.activeElement).toBe(heading));
    if(isRoom(destination.id)){await user.click(screen.getByRole('button',{name:`Close ${destination.title} exhibits and return to room`}));await user.click(screen.getByRole('link',{name:destination.id==='engineering'?'Previous room: Library':destination.id==='business'?'Next room: Library':'Previous room: Engineering'}));if(destination.id==='photography')await user.click(screen.getByRole('link',{name:'Previous room: Library'}));}else await user.click(screen.getByRole('button',{name:`Exit ${destination.title} and return to library`}));
    await waitFor(()=>expect(location.pathname).toBe('/'));
    await waitFor(()=>expect(document.activeElement).toBe(screen.getByRole('button',{name:'Explore'})));
  });
  it('exposes three direct portfolio-room links',async()=>{
    history.replaceState({},'', '/');const user=userEvent.setup();render(<App/>);
    const nav=screen.getByRole('navigation',{name:'Choose a portfolio room'});
    expect([...nav.querySelectorAll('a')].map(a=>a.getAttribute('href'))).toEqual(['/engineering','/photography','/business']);
    await user.click(nav.querySelector('a[href="/business"]')!);
    await screen.findByRole('heading',{name:/^Business/,level:1});
    expect(screen.getByRole('region',{name:'Business 3D room'})).toBeTruthy();
    await user.click(await screen.findByRole('button',{name:'View full portfolio'}));
    expect(await screen.findByRole('heading',{name:'McGowen Media'})).toBeTruthy();
  });
  it('opens a linked collection directly and supports browser Back',async()=>{
    const user=userEvent.setup();history.replaceState({},'', '/engineering');render(<App/>);
    await screen.findByRole('heading',{name:/^Engineering/,level:1});
    await user.click(await screen.findByRole('button',{name:'View full portfolio'}));
    await screen.findByRole('dialog',{name:/Engineering/});
    expect(document.querySelector('#project-rocketry')).toBeNull();
    expect(document.querySelector('#project-gameboy .engineering-mentions')).toBeTruthy();
    expect(document.querySelector('#project-filament')).toBeTruthy();
    await user.click(screen.getByRole('button',{name:'Close Engineering exhibits and return to room'}));
    await user.click(screen.getByRole('link',{name:'Previous room: Library'}));
    await act(async()=>history.back());
    await waitFor(()=>expect(location.pathname).toBe('/engineering'));
  });
  it('features current brand work and identifies the affiliate disclosure',async()=>{
    history.replaceState({},'', '/about');render(<App/>);
    await screen.findByRole('heading',{name:/^About Me/,level:1});
    expect(screen.getByRole('link',{name:/Brainfrog: view posted work/})).toBeTruthy();
    expect(screen.getByText('Gifted S98 · affiliate link and commission disclosure in post')).toBeTruthy();
  });
});
describe('room menu controls',()=>{
  it('mutes room ambience from the menu',async()=>{
    history.replaceState({},'', '/');const user=userEvent.setup();render(<App/>);
    await waitFor(()=>expect(audio.start).toHaveBeenCalled());
    await user.click(screen.getByRole('button',{name:'Record player · Stop music'}));
    expect(audio.pause).toHaveBeenCalled();
  });
  it('switches the darkroom and immediately refreshes posts on every click',async()=>{
    const refresh=vi.spyOn(instagramMedia,'refreshRecentPosts').mockResolvedValue(null);
    history.replaceState({},'', '/');const user=userEvent.setup();const {container}=render(<App/>);
    await user.click(screen.getByRole('button',{name:'Darkroom'}));
    expect(container.firstElementChild?.getAttribute('data-lighting')).toBe('darkroom');
    await user.click(screen.getByRole('button',{name:'Darkroom'}));
    expect(container.firstElementChild?.getAttribute('data-lighting')).toBe('lamplight');
    expect(refresh).toHaveBeenCalledTimes(2);refresh.mockRestore();
  });
});

