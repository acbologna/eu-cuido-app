import { parseRichText } from '@eu-cuido/core';
import { Fragment } from 'react';

export function RichText({ text }: { text: string }) {
  const lines = parseRichText(text);
  return (
    <>
      {lines.map((segs, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {segs.map((s, j) => {
            let node: React.ReactNode = s.text;
            if (s.bold) node = <strong>{node}</strong>;
            if (s.italic) node = <em>{node}</em>;
            if (s.strike) node = <s>{node}</s>;
            return <Fragment key={j}>{node}</Fragment>;
          })}
        </Fragment>
      ))}
    </>
  );
}
