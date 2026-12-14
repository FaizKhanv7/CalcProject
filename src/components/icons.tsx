// Arrow Right, Arrow Down, Arrow Up Right and X, bold, from Phosphor Icons, the set Kumo uses. MIT: public/licenses/phosphor-icons.txt
const paths = {
  right: 'M224.49,136.49l-72,72a12,12,0,0,1-17-17L187,140H40a12,12,0,0,1,0-24H187L135.51,64.48a12,12,0,0,1,17-17l72,72A12,12,0,0,1,224.49,136.49Z',
  down: 'M208.49,152.49l-72,72a12,12,0,0,1-17,0l-72-72a12,12,0,0,1,17-17L116,187V40a12,12,0,0,1,24,0V187l51.51-51.52a12,12,0,0,1,17,17Z',
  upRight: 'M204,64V168a12,12,0,0,1-24,0V93L72.49,200.49a12,12,0,0,1-17-17L163,76H88a12,12,0,0,1,0-24H192A12,12,0,0,1,204,64Z',
  close: 'M208.49,191.51a12,12,0,0,1-17,17L128,145,64.49,208.49a12,12,0,0,1-17-17L111,128,47.51,64.49a12,12,0,0,1,17-17L128,111l63.51-63.52a12,12,0,0,1,17,17L145,128Z',
};

function Icon({ name }: { name: keyof typeof paths }) {
  return <svg className="icon" viewBox="0 0 256 256" width="16" height="16" aria-hidden="true"><path d={paths[name]} /></svg>;
}

export const Arrow = ({ direction = 'right' }: { direction?: 'right' | 'down' | 'upRight' }) => <Icon name={direction} />;
export const Close = () => <Icon name="close" />;
