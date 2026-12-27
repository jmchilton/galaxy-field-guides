# Two genes in four files. The fourth file has them in the other order. Run in the tool's container.
# small/<n>.tsv: Geneid s, geneA 100, geneB 5. small/4.tsv: geneB first. small/bare<n>.tsv: the same without the first line.
# small/star<n>.tsv: geneA 100 2 98, geneB 5 5 0, without column names.
suppressMessages({library(DESeq2);library(tools)}); source('/t/get_deseq_dataset.R')
st<-function(p) data.frame(sample=1:4,filename=sprintf('/w/small/%s%d.tsv',p,1:4),Condition=factor(c('a','a','b','b')),row.names=paste0('s',1:4))
g<-function(p,h) print(counts(get_deseq_dataset(st(p),h,~Condition,NULL,NULL,NULL)))
g('',TRUE); g('star',NULL); try(g('bare',NULL))
