import * as React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: 'section' | 'div' | 'article';
  padded?: boolean;
}

export function Card({
  as: Tag = 'section',
  padded = true,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <Tag
      className={[
        'bg-surface rounded-[20px] shadow-sm',
        padded ? 'p-5 md:p-6' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export default Card;
