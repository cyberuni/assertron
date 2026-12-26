// @ts-check
import starlight from '@astrojs/starlight'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'

// The pull request preview builds under another base path.
const base = process.env.SITE_BASE ?? '/assertron/'

export default defineConfig({
	site: 'https://cyberuni.github.io',
	base,
	server: { open: base },
	vite: { plugins: [tailwindcss()] },
	integrations: [
		starlight({
			title: 'assertron',
			description: 'Assertions for errors, promises, partial object shapes and the order code runs in.',
			favicon: '/img/logo.svg',
			logo: {
				light: './src/assets/logo-light.svg',
				dark: './src/assets/logo-dark.svg',
				alt: 'assertron',
			},
			social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/cyberuni/assertron' }],
			customCss: ['./src/styles/global.css'],
			sidebar: [
				{ label: 'Overview', link: '/' },
				{ label: 'assertron', slug: 'reference' },
				{ label: 'AssertOrder', slug: 'order' },
			],
		}),
	],
})
