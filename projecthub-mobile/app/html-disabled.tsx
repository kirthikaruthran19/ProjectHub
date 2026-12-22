import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

export default function Root({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1"
        />

        <ScrollViewStyleReset />

        <style>
          {`
            * {
              box-sizing: border-box;
            }

            html,
            body {
              width: 100%;
              min-height: 100%;
              margin: 0;
              padding: 0;
              overflow-x: hidden;
              background: #F3F7FF;
            }

            body {
              min-height: 100vh;
            }

            #root {
              width: 100%;
              min-height: 100vh;
              display: flex;
              flex: 1;
              overflow-x: hidden;
            }

            #root > * {
              width: 100%;
              max-width: 100%;
            }

            ::-webkit-scrollbar:horizontal {
              display: none;
              height: 0;
            }

            * {
              scrollbar-width: thin;
              scrollbar-color: transparent transparent;
            }
          `}
        </style>
      </head>

      <body>{children}</body>
    </html>
  );
}