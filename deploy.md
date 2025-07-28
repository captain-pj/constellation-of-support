# Deployment Guide

## Quick Deploy to Netlify

### Option 1: Drag & Drop (Easiest)

1. **Prepare your files**:

   - Make sure all your files are in the project directory
   - Remove any unnecessary files (node_modules, .DS_Store, etc.)

2. **Deploy**:
   - Go to [netlify.com](https://netlify.com)
   - Sign up/login with your GitHub account
   - Drag and drop your project folder onto the Netlify dashboard
   - Wait for deployment to complete
   - Your site will be live at a random URL (e.g., `https://amazing-name-123456.netlify.app`)

### Option 2: GitHub Integration (Recommended)

1. **Push to GitHub**:

   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/yourusername/constellation-of-support.git
   git push -u origin main
   ```

2. **Connect to Netlify**:

   - Go to [netlify.com](https://netlify.com)
   - Click "New site from Git"
   - Choose GitHub and select your repository
   - Configure build settings:
     - Build command: (leave empty)
     - Publish directory: `.`
   - Click "Deploy site"

3. **Custom Domain** (Optional):
   - In your Netlify dashboard, go to "Domain settings"
   - Add your custom domain
   - Follow the DNS configuration instructions

## Pre-Deployment Checklist

- [ ] All files are in the correct locations
- [ ] `index.html` is in the root directory
- [ ] All image paths are relative (start with `./` or `/`)
- [ ] No hardcoded localhost URLs
- [ ] Test locally to ensure everything works
- [ ] Check browser console for any errors

## Post-Deployment

1. **Test your live site**:

   - Check all features work correctly
   - Test on different devices/browsers
   - Verify images load properly
   - Test social media links

2. **Performance optimization**:

   - Enable Netlify's CDN (automatic)
   - Check loading times
   - Optimize images if needed

3. **Analytics** (Optional):
   - Add Google Analytics
   - Set up Netlify Analytics

## Troubleshooting

### Images not loading?

- Check file paths are relative
- Ensure images are included in deployment
- Check browser console for 404 errors

### JSON files not loading?

- Verify MIME types are correct
- Check CORS settings if needed

### Performance issues?

- Enable Netlify's asset optimization
- Consider image compression
- Check for large file sizes

## Environment Variables

If you need to add environment variables later:

1. Go to Netlify dashboard
2. Site settings → Environment variables
3. Add any API keys or configuration

## Continuous Deployment

With GitHub integration, your site will automatically redeploy when you push changes to your main branch.
