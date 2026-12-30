import mint from './assets/mint.webp'
import java from './assets/java.webp'
import tree from './assets/tree.webp'

export const products = [
  {
    id: 'bac-ha', name: 'Bạc hà', image: mint, volume: '10 ml',
    scent: 'The mát như lá bạc hà vừa vò nhẹ.',
    detail: 'Hương the rõ ngay từ đầu, rồi dịu dần, để lại chút ngọt mát của lá non.'
  },
  {
    id: 'sa-java', name: 'Sả Java', image: java, volume: '10 ml', spray: true,
    scent: 'Hương sả ấm xen chút thanh của vỏ chanh.',
    detail: 'Mùi chanh thoảng qua trước, sau đó là hương sả xanh, ấm và hơi cay như khi đập dập một nhánh sả tươi.'
  },
  {
    id: 'tram-tra', name: 'Tràm trà', image: tree, volume: '10 ml',
    scent: 'Hương lá tràm đậm, phảng phất mùi gỗ.',
    detail: 'Nốt thảo mộc hơi cay ở đầu hương nhường chỗ cho mùi gỗ khô nhẹ và chút the mát.'
  }
]
