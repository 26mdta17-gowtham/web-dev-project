# SoleStyle — Project Explanation

This document explains the project structure, technology stack, server setup, HTTP requests, database, and user flow. It is written as a presentation reference and can be formatted or exported as a PDF.

## 1. Project introduction

**SoleStyle is a demo online footwear store.** A customer can browse shoes, view featured products from different angles, choose a size, customize some details, create an account, add items to a cart, and complete a simulated checkout.

The project has three main parts:

1. **Frontend:** HTML, CSS, and browser-side JavaScript build the pages and handle interactions.
2. **Backend:** Node.js runs the server, and Express handles HTTP requests and API routes.
3. **Database:** MySQL stores account and session information and, when configured, orders and order items.

The overall architecture is:

```text
Browser → Express server running on Node.js → MySQL database
```

The browser also stores some convenience data locally, such as the cart and theme preference.

## 2. Project folder and file structure

```text
premium-shoe-store/
├── server.js
├── db.js
├── schema.sql
├── package.json
├── package-lock.json
├── pnpm-lock.yaml
├── .env.example
├── .env
├── .gitignore
├── index.html
├── auth.html
├── css/
│   └── styles.css
├── js/
│   ├── app.js
│   ├── auth.js
│   ├── data.js
│   └── charm3d.js
├── public/
│   └── images/
│       ├── aether/     (eight numbered image frames)
│       ├── onyx/       (eight numbered image frames)
│       ├── sierra/     (eight numbered image frames)
│       └── other product and hero images
├── SoleStyle_Web_Tech_Project_Report.docx
└── node_modules/       (installed packages)
```

### What each file and folder does

| File or folder | Purpose |
|---|---|
| `index.html` | Main storefront page. It contains the hero section, featured products, catalog, product-detail area, customization interface, cart, and checkout UI. It loads the storefront scripts. |
| `auth.html` | Login and registration page. |
| `css/styles.css` | Shared visual design, layout, responsive styling, and theme styles. |
| `js/data.js` | Product catalog and available shoe sizes. The catalog is currently defined in JavaScript rather than loaded from MySQL. |
| `js/app.js` | Main storefront behavior: displaying products, filtering categories, image rotation and zoom, cart state, customization, authentication checks, and checkout. |
| `js/auth.js` | Login and sign-up form behavior, browser-side validation, and requests to the authentication API. |
| `js/charm3d.js` | Uses Three.js to render the 3D charm preview in the customizer. |
| `public/images/` | Product and promotional images. Featured shoes have eight numbered frames each; the viewer switches frames to create a 360-degree effect. |
| `server.js` | Starts the Express web server, serves frontend files, and defines API routes. |
| `db.js` | Configures the MySQL connection pool and creates the user and session tables at startup. |
| `schema.sql` | Database setup script: defines tables and inserts sample product and order data. It drops and recreates some tables, so it is for setup/demo use, not to rerun against data that must be preserved. |
| `package.json` | Lists Node.js dependencies and commands such as `npm run dev` and `npm start`. |
| `package-lock.json`, `pnpm-lock.yaml` | Lock dependency versions for npm and pnpm installs. |
| `.env.example` | Template showing which environment settings the app expects. |
| `.env` | Local environment configuration. It is excluded from version control; do not include its values in a presentation or share them publicly. |
| `.gitignore` | Excludes local configuration and installed dependencies from version control. |
| `SoleStyle_Web_Tech_Project_Report.docx` | Project report document. |
| `node_modules/` | Installed dependency packages. These are not application source files. |

## 3. Technologies used

- **HTML** describes the page content and form structure.
- **CSS** controls the appearance, layout, responsive behavior, and themes.
- **Browser JavaScript** handles interactions such as filtering, cart operations, authentication requests, and checkout.
- **Node.js** runs JavaScript on the server.
- **Express** is the web framework used to serve files and define API routes.
- **MySQL** stores account/session information and supports the order data model.
- **mysql2** connects the Node.js application to MySQL.
- **Three.js** renders the 3D charm preview.
- **Razorpay checkout script** is included in the storefront, but the current checkout flow uses a simulator unless configured with a real payment key.

## 4. How the Node.js server is established

The server setup is in `server.js`.

1. Node.js starts executing `server.js`.
2. The app loads environment settings and imports Express, Node.js utilities, and the database module.
3. An Express application is created.
4. Middleware is registered:
   - `express.json()` lets the server read JSON request bodies.
   - `express.static(...)` serves frontend files such as HTML, CSS, JavaScript, and images.
5. API routes are registered for authentication, checkout, and orders.
6. A fallback route sends `index.html` for paths that do not match an earlier route.
7. `app.listen(...)` starts listening on the configured port, which defaults to **3000**.

The server and frontend are served from the same origin. Therefore, a browser call such as `fetch('/api/auth/login')` sends the request to this Express server.

### Running the project locally

1. Install Node.js and MySQL if they are not already installed.
2. Configure local database settings using `.env.example` as a guide. Do not copy real credentials into source code.
3. Create and initialize the demo database using `schema.sql` if appropriate. Be aware that the script drops and recreates some tables.
4. Install dependencies with `npm install`.
5. Start the server with:

   ```bash
   npm run dev
   ```

   The project also defines `npm start`.

6. Open `http://localhost:3000` in a browser.

The database connection is optional for starting the web app. If MySQL is unavailable, the server reports that condition; routes requiring the database cannot provide their normal account/session behavior.

## 5. Node.js and Express compared with a Java Servlet

Both a Node/Express app and a Java Servlet application can receive HTTP requests and return responses. The primary difference is their runtime and programming model.

| Node.js and Express in this project | Java Servlet approach |
|---|---|
| JavaScript runs on the Node.js runtime. | Java code runs in a Java runtime. |
| Express is the web framework. | The Servlet API defines the servlet programming model. |
| Routes are registered with methods such as `app.get(...)` and `app.post(...)`. | A servlet handles requests through methods such as `doGet()` and `doPost()`. |
| The application starts its server with `app.listen(...)`. | A servlet is normally deployed to a servlet container such as Tomcat, which manages its lifecycle. |

A concise presentation comparison is:

> “A Servlet is a Java web component managed by a servlet container. In this project, Node.js is the runtime and Express is the web framework. Express routes fill a similar request-handling role to servlet methods, but they are not Java Servlets.”

Node.js is commonly used with asynchronous I/O, which is useful when the server is waiting for database or network work. The exact concurrency model differs from a traditional servlet setup, although Java servlet containers can also support asynchronous processing.

## 6. GET and POST requests

HTTP methods tell the server what kind of operation the browser is asking it to perform.

- **GET** is generally used to retrieve information.
- **POST** is generally used to submit data or trigger an action.

For form submissions, this project sends JSON from the browser. The `express.json()` middleware parses it, and the route reads it from `req.body`.

### API routes in this project

| Method and route | Purpose |
|---|---|
| `GET /api/auth/session` | Checks the browser’s session cookie and returns the signed-in user if the session is valid. |
| `POST /api/auth/signup` | Submits registration details and creates an account. |
| `POST /api/auth/login` | Submits email and password to sign in. |
| `POST /api/auth/logout` | Ends the server-side session and clears the session cookie. |
| `POST /api/orders` | Submits an order and its items. |
| `POST /api/checkout` | A mock checkout/order route in the server. The current storefront checkout does not call this route directly. |

The browser also makes GET requests for static files—for example, the HTML page, stylesheet, scripts, and product images. The project does not currently define PUT or DELETE API routes.

### Example request flow

When a user submits a login form:

1. The browser-side JavaScript gathers the email and password.
2. It sends a POST request to `/api/auth/login` with a JSON body.
3. Express receives the request and parses the JSON body.
4. The route checks the credentials and communicates with MySQL.
5. The server sends an HTTP status and JSON response to the browser.
6. The browser handles the response—for example, showing an error or navigating to the storefront.

## 7. How account login works

1. A user enters details in `auth.html`.
2. `js/auth.js` validates the form in the browser and sends a POST request to the server.
3. For sign-up, `server.js` validates the submitted values, hashes the password using Node.js `crypto.scrypt`, and saves the account in MySQL.
4. For login, the server retrieves the stored password hash and checks the submitted password against it.
5. If successful, the server creates a session and sends a cookie marked `HttpOnly`.
6. Later, the browser calls `GET /api/auth/session`. The server uses the cookie to find and validate the session in MySQL.

The app also stores a user object in browser `localStorage` for frontend convenience. The server-side session check—not that local storage value—is what protects the API routes.

## 8. Storefront, cart, and customization

- `js/data.js` supplies six products and the available sizes.
- `js/app.js` renders the featured products and catalog, and filters products by category.
- Three featured products use eight images each. Dragging or moving the image slider switches between those frames to create a 360-degree viewing effect.
- A customer can choose a size and options such as laces, insole, material, and charm.
- `js/charm3d.js` supplies the Three.js charm preview.
- Cart items and the selected theme are stored in browser `localStorage`, so they can remain available after a reload in that browser.
- Product browsing currently uses the JavaScript catalog; it does not retrieve the catalog from MySQL.

## 9. Checkout and order storage

Checkout requires an authenticated user. After the checkout form is validated, the current payment flow uses a **simulated test-mode payment** unless a real Razorpay setup is supplied.

After the payment flow, the browser sends a POST request to `/api/orders`. The server saves the order and its items to MySQL when the required database tables are available. When it receives a successful response, the frontend clears the cart and shows an order confirmation.

**Presentation note:** describe payment as a demo/simulation, not as a fully integrated live payment system. The project demonstrates a checkout interaction; it does not, by default, process a real payment.

## 10. Database overview

The project uses MySQL through the `mysql2` package.

- `db.js` creates a connection pool and ensures that the `users` and `user_sessions` tables exist.
- `schema.sql` describes the broader demo schema, including `products`, `orders`, and `order_items`, and inserts sample data.
- The authentication routes use the database for users and sessions.
- The order route writes order and item information when the database and required tables are available.
- The current storefront product list is defined in `js/data.js`, not fetched from the `products` table.

The `.env` file supplies local configuration such as the server port and database connection settings. It is not a file to publish or present with its private values.

## 11. Suggested spoken presentation

> “Our project is SoleStyle, a premium footwear storefront. It lets customers browse shoes, see featured products from multiple angles, choose a size, customize a pair, create an account, and go through a demo checkout.
>
> The frontend uses HTML for the pages, CSS for presentation, and JavaScript for the interactive behavior. Product details are currently stored in a JavaScript data file. The cart is kept in browser local storage. Three.js is used for the 3D charm preview.
>
> The backend is built with Node.js and Express. Express serves the website files and defines API routes. When a user signs up or logs in, the browser sends a POST request with JSON. The server validates the data, stores account information in MySQL, and creates a session cookie. The browser later uses a GET request to check that session.
>
> We use MySQL for account and session data, and the database schema also supports orders and order items. When checkout completes in the demo flow, the frontend sends an order to the server to save.
>
> This differs from a Servlet project because we use JavaScript on Node.js with Express routes, rather than Java servlet classes managed by a servlet container. Both approaches handle HTTP requests and responses, but they use different runtimes and frameworks. Our payment flow is currently simulated, so it demonstrates the checkout interaction rather than processing a real payment.”

## 12. Possible questions and answers

### Why use Node.js?

Node.js lets us write the server side in JavaScript and provides an event-driven model commonly used for web servers and asynchronous operations.

### What does Express do?

Express is the framework layered on Node.js. It helps define routes, middleware, and responses without writing all HTTP handling from scratch.

### What is the difference between GET and POST?

GET requests retrieve information, while POST requests submit data or perform an action. For example, the app uses GET to check the login session and POST to submit login details.

### Where is the cart stored?

The cart is stored in the browser’s `localStorage`. That keeps the cart in that browser but does not make it a server-side cart shared across devices.

### Are products loaded from MySQL?

Not currently. The storefront catalog and sizes are defined in `js/data.js`. The SQL schema includes a products table and sample data, but the current frontend uses its JavaScript catalog.

### Is this a live payment system?

No. The default checkout uses a simulated test flow. It demonstrates the sequence of checkout and order submission but should not be described as processing live payments.

### What is a session cookie used for?

After login, the server creates a session and sends a cookie to the browser. The browser includes that cookie in later requests, allowing the server to verify the user’s session.

### How is this different from a Servlet?

A Servlet is a Java component managed by a servlet container. This project uses JavaScript running on Node.js, with Express handling routes. Both can handle HTTP requests, but their languages, runtimes, and frameworks differ.

