import type { SignalName } from '@reach/shared-types';

/** One outline per signal, drawn on a 20x20 grid. Reply, repost, like and share follow X's own icons. */
export const SIGNAL_ICONS: Record<SignalName, string> = {
  favorite: 'M10 16.5S3 12.6 3 7.9a3.6 3.6 0 0 1 7-1.3 3.6 3.6 0 0 1 7 1.3c0 4.7-7 8.6-7 8.6z',
  reply: 'M3 9.2C3 5.8 6 3.4 10 3.4s7 2.4 7 5.8-3 5.8-7 5.8v2.6C6 16 3 13 3 9.2z',
  retweet: 'M5.5 13.5V7a2 2 0 0 1 2-2H12M3 11l2.5 2.5L8 11M14.5 6.5V13a2 2 0 0 1-2 2H8M17 9l-2.5-2.5L12 9',
  quote: 'M4 16l.8-3.2L13.6 4a1.7 1.7 0 0 1 2.4 2.4l-8.8 8.8L4 16z',
  share: 'M10 12.5V3.5M6.8 6.5L10 3.3l3.2 3.2M4 11.5V15a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 16 15v-3.5',
  share_via_dm: 'M3.5 5h13v10h-13zM3.5 6l6.5 5 6.5-5',
  share_via_copy_link: 'M8.5 11.5a3 3 0 0 0 4.3 0l2.6-2.6a3 3 0 0 0-4.3-4.3l-1 1M11.5 8.5a3 3 0 0 0-4.3 0l-2.6 2.6a3 3 0 0 0 4.3 4.3l1-1',
  click: 'M5 4l11 5.2-4.7 1.6L9.6 15.6z',
  profile_click: 'M7 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M4 16.5c.6-3 3-4.5 6-4.5s5.4 1.5 6 4.5',
  follow_author: 'M5 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2.5 16.5c.5-3 2.6-4.5 5.5-4.5s5 1.5 5.5 4.5M15.5 5.5v5M13 8h5',
  photo_expand: 'M5 4h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3.5 14.5l4.3-4.3 3 3 2-2 3.7 3.5M12.8 7.6h.01',
  vqv: 'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M8.6 7.2v5.6l4.4-2.8z',
  dwell: 'M4 5h12M4 9h12M4 13h5M12 14l1.8 1.8L17 12.5',
  cont_dwell_time: 'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M10 6v4.2l2.8 1.8',
  cont_click_dwell_time: 'M6 3.5h8M6 16.5h8M7 3.5c0 4 6 5 6 6.5s-6 2.5-6 6.5M13 3.5c0 4-6 5-6 6.5s6 2.5 6 6.5',
  quoted_click: 'M4.5 14c2-.6 3.2-2.2 3.2-4.5V6H3.8v3.8h3.9M12.8 14c2-.6 3.2-2.2 3.2-4.5V6h-3.9v3.8H16',
  quoted_vqv: 'M5 4.5h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM8.6 7.6v4.8l3.9-2.4z',
  topic_consistency: 'M7.5 3.5l-1.5 13M14 3.5l-1.5 13M3.8 7.5h13M3.2 12.5h13',
  not_dwelled: 'M5 5l5 4.5L15 5M5 10.5l5 4.5 5-4.5',
  not_interested: 'M3 10s2.6-4.5 7-4.5 7 4.5 7 4.5-2.6 4.5-7 4.5S3 10 3 10zM4.5 15.5l11-11',
  block_author: 'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M5 15L15 5',
  mute_author: 'M3.5 8v4h2.7l3.8 3V5L6.2 8zM13 8l4 4M17 8l-4 4',
  report: 'M5 17V3.5M5 4.5h9.5l-2 3 2 3H5',
  ad_disclosure: 'M3.5 8.5v3l9 3.5V5zM15 8.2a2.6 2.6 0 0 1 0 3.6M5.8 12.6v3H8v-2',
  post_frequency: 'M4 7l6-3 6 3-6 3zM4 10.5l6 3 6-3M4 13.8l6 3 6-3',
};

/** Tips without a signal come from the AI check. */
export const AI_ICON = 'M10 3.5c.6 3.8 2.2 5.6 6 6.5-3.8.9-5.4 2.7-6 6.5-.6-3.8-2.2-5.6-6-6.5 3.8-.9 5.4-2.7 6-6.5z';
