# BOLD Snacks

Redesign conceitual, em português, inspirado na especificação de interação STRIDE. A página está em `dist/` e pode ser hospedada por qualquer servidor estático. Para abrir o código localmente, execute `python3 -m http.server 8000 --directory dist` a partir da pasta do projeto e visite http://localhost:8000/.

O carrossel, a barra vinculada ao scroll e o rótulo usam Three.js 0.160.0. Navegadores sem WebGL usam as mesmas posições e ângulos com transformações CSS. O site respeita a preferência de movimento reduzido.

A sacola fica no navegador. As páginas de produto e o botão de montar caixa levam à loja oficial. O trio local não é enviado ao checkout da BOLD.

A frente usa as fotografias de embalagem fornecidas no briefing. Algumas mostram embalagens anteriores com 20 g. Os painéis do verso usam dados da linha atual de 60 g, publicados no [comparativo da BOLD](https://www.boldsnacks.com.br/pages/comparativo-de-produtos). O verso é uma composição da experiência, e os links de produto levam aos rótulos oficiais.
