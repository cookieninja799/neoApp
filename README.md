# Near Earth Object (NEO) Tracker

The NEO Tracker is a web application built with Next.js that shows the near-Earth objects (NEOs) passing Earth today, using NASA's open API. Where the project is heading is in [docs/VISION.md](docs/VISION.md): a full-screen 3D scene driven by each day's NEOs.

## What works today

- **Daily summary**: how many NEOs have a close approach today, how many NASA classes as potentially hazardous, and the smallest miss distance.
- **Today's NEO list**: each NEO's estimated diameter, speed and miss distance, with a link to its NASA JPL page.

![image](https://github.com/cookieninja799/neoApp/assets/52760166/4e46afcd-6db9-401e-a6e9-1244ebc97ff1)

"Potentially hazardous" is NASA's classification of an orbit that comes close to Earth's, for an object above a size threshold. It does not mean the object is a danger today.

## The 3D Scene

The 3D Scene is built with `@react-three/fiber` and `three`, showing Earth at the center, the Moon's orbit as a yardstick ring (1 lunar distance), and one object per NEO passing today.

### Asset provenance

- **Earth texture** (`public/textures/earth-blue-marble.png`, 1024×512 PNG): *Blue Marble - A Seamless Image Mosaic of the Earth (WMS)* (ID 2915, released February 16, 2004; visualizations by Eric Sokolowsky).
  - **NASA source page:** https://svs.gsfc.nasa.gov/2915 (file: `https://svs.gsfc.nasa.gov/vis/a000000/a002900/a002915/bluemarble-1024.png`), fetched `2026-12-06`.
  - **Credit:** NASA/Goddard Space Flight Center Scientific Visualization Studio. The Blue Marble Next Generation data is courtesy of Reto Stockli (NASA/GSFC) and NASA's Earth Observatory.
  - **Reuse policy:** [NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/): *"NASA content – images, audio, video, and media files used in the rendition of 3-dimensional models, such as texture maps and polygon data in any format – generally are not subject to copyright in the United States. You may use this material for educational or informational purposes, including photo collections, textbooks, public exhibits, computer graphical simulations and Internet Web pages. This general permission extends to personal Web pages. ... NASA content used in a factual manner that does not imply endorsement may be used without needing explicit permission. NASA should be acknowledged as the source of the material."*

## Getting Started

To run the NEO Tracker locally, follow these steps:

1. **Clone the repository**

    ```bash
    git clone https://github.com/cookieninja799/neoApp
    cd neoApp
    ```

2. **Install dependencies**

    Using npm:

    ```bash
    npm install
    ```

    Or using yarn:

    ```bash
    yarn install
    ```

3. **Set up environment variables**

    Create a `.env.local` file in the project root with your NASA API key (free at [api.nasa.gov](https://api.nasa.gov/)):

    ```plaintext
    NASA_API_KEY=YOUR_NASA_API_KEY_HERE
    ```

4. **Run the development server**

    ```bash
    npm run dev
    ```

    Or with yarn:

    ```bash
    yarn dev
    ```

    Visit [http://localhost:3000](http://localhost:3000) to view the application.

## Roadmap

The direction is set in [docs/VISION.md](docs/VISION.md). Next:

- **The scene**: a full-screen 3D scene of today's NEOs around Earth, with the Moon's orbit as a yardstick, replacing the placeholder globe.
- **Learning in the scene**: terms explained where they appear, with links out to NASA and related sources.

Undecided: browsing other dates, and using NASA's Horizons system for real approach directions.

## Contributing

Contributions are welcome! Whether it's submitting an issue, proposing a feature, or submitting a pull request, all contributions are appreciated.

## Learn More

- [Next.js Documentation](https://nextjs.org/docs) - Learn about Next.js features and API.
- [NASA API](https://api.nasa.gov/) - Explore the APIs provided by NASA, including the NEO Web Service.
- [React Three Fiber Documentation](https://r3f.docs.pmnd.rs/) - Learn about building 3D scenes with Three.js and React.
- [Horizons API Documentation](https://ssd-api.jpl.nasa.gov/doc/horizons.html) - Learn more about the Horizons system and how to access precise ephemeris data for celestial objects.

## Deploying Your Project

Deploying your Next.js app is easy with the Vercel platform, optimized for Next.js projects. [Start your deployment](https://vercel.com/new) and enjoy the benefits of serverless functions, global CDN, and more.

## License

This project is open source and available under the [MIT License](LICENSE).
