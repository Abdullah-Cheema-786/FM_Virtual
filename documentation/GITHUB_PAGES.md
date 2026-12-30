# Deploying on GitHub Pages

1. Create a new repository on GitHub (for example `fluid-mechanics-lab`). It can be public or private (Pages on a private repository needs a paid plan).
2. Upload the **contents** of this folder so that `index.html` sits at the top level of the repository. With git:
   ```
   git init
   git add .
   git commit -m "Syed Saqib Fluid Mechanics Lab"
   git branch -M main
   git remote add origin https://github.com/<your-user>/fluid-mechanics-lab.git
   git push -u origin main
   ```
3. In the repository open **Settings → Pages**. Under **Build and deployment** choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. After a minute the site is at `https://<your-user>.github.io/fluid-mechanics-lab/`.
5. Open the address, check the splash screen, then open two or three experiments.

Notes

- All paths in the site are relative, so the repository name does not matter.
- The site needs no build step. A `.nojekyll` file is included so GitHub serves every folder as it is.
- Student progress is stored in each visitor's own browser. It is not sent anywhere.
- Three.js and Chart.js load from CDNs. If the site must work without internet, see the offline note in `README.md`.
